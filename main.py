import logging
import os
import redis
import jinja2
import json
import datetime
import requests
import yaml
import smtplib
import ssl
import feedparser
from email.mime.text import MIMEText
from email.utils import parsedate_to_datetime
from fastapi import FastAPI, Request, Response, Depends, HTTPException
from fastapi.responses import HTMLResponse, PlainTextResponse, RedirectResponse
from fastapi_camelcase import CamelModel
from google.cloud import ndb, tasks_v2
from models import Entry
from admin import oauth_router, router as admin_router
from utils import html_to_plain_text
from seo import (
    canonical_host_redirect,
    index_html_available,
    legacy_redirect,
    render_index_html,
    robots_txt,
    sitemap_xml,
)

logger = logging.getLogger('uvicorn')
ndb_client = ndb.Client()
tasks_client = tasks_v2.CloudTasksClient()
project_name = 'mnemonic-official-py3'
tasks_location = 'asia-northeast1'

jinja_environment = jinja2.Environment(
    loader=jinja2.FileSystemLoader(os.path.join(os.path.dirname(__file__), 'templates'))
)


async def create_context():
    with ndb_client.context():
        yield

app = FastAPI(dependencies=[Depends(create_context)], redirect_slashes=False)
app.include_router(oauth_router)
app.include_router(admin_router)

with open('secret.yaml') as file:
    SECRET = yaml.safe_load(file.read())

redis_client = redis.StrictRedis(**SECRET['redis'], health_check_interval=30, decode_responses=True)

NOTE_RSS_URL = 'https://note.com/mnemonic_co_jp/rss'


class QueryParams:
    def __init__(self, sort: str = None, fields: str = None, limit: int = None, cursor: str = None, offset: int = None) -> None:
        self.orders = sort.split(',') if sort else None
        self.include = fields.split(',') if fields else None
        self.limit = limit
        self.offset = offset or 0
        self.start_cursor = ndb.Cursor(urlsafe=cursor) if cursor else None

    def get_keystring(self) -> str:
        order_string = ','.join(self.orders) if self.orders else ''
        include_string = ','.join(self.include) if self.include else ''
        return f'{order_string}:{include_string}:{self.limit}:{self.offset}:{str(self.start_cursor.urlsafe(), 'utf8') if self.start_cursor else ''}'


def fetched_response(query: ndb.query.Query, params: QueryParams, response: Response) -> list[dict]:
    redis_key = f'entries:{params.get_keystring()}'
    resp_json = redis_client.get(redis_key)
    if resp_json:
        logger.info(f'"redis": Getting value \'{redis_key}\'')
        resp = json.loads(resp_json)
        if resp['cursor']:
            response.headers['X-Next-Cursor'] = resp['cursor']
        return resp['data']
    if params.orders:
        query = query.order(*params.orders)
    if params.limit:
        entries, cursor, more = query.fetch_page(params.limit, start_cursor=params.start_cursor, offset=params.offset)
        if more:
            response.headers['X-Next-Cursor'] = str(cursor.urlsafe(), 'utf8')
        data = [e.to_dict(include=params.include) for e in entries]
        redis_client.set(redis_key, json.dumps({
            'data': data,
            'cursor': str(cursor.urlsafe(), 'utf8') if more else None
        }, default=str))
        return data
    data = [e.to_dict(include=params.include) for e in query]
    redis_client.set(redis_key, json.dumps({
        'data': data,
        'cursor': None
    }, default=str))
    return data


class TinyEntryModel(CamelModel):
    id: int
    title: str


class EntryModel(CamelModel):
    id: int
    title: str
    date: datetime.datetime
    tweet_ids: list[str] = None
    body: str = None
    tags: list[str] = None
    previous: TinyEntryModel | None = None
    next: TinyEntryModel | None = None


@app.get('/_ah/warmup')
def warmup() -> dict[str, str]:
    try:
        redis_client.ping()
    except Exception as e:
        logger.warning(e)
    return {'status': 'ok'}


@app.get('/api/entries/')
def fetch_entries(response: Response, params: QueryParams = Depends(QueryParams)) -> list[EntryModel]:
    return fetched_response(Entry.query().filter(Entry.is_published == True, Entry.is_deleted == False), params, response)


@app.get('/api/entries/{id}')
@app.get('/api/entries/{id}/{action}')
def get_entry(id: int, action: str = '') -> EntryModel:
    if action == 'preview':
        raise HTTPException(status_code=404, detail='その記事は存在しません。')
    redis_key = f'entry:{id}'
    result_json = redis_client.get(redis_key)
    if result_json:
        logger.info(f'"redis": Getting value \'{redis_key}\'')
        return json.loads(result_json)
    entry = Entry.get_by_id(id)
    if not entry or not entry.is_published or entry.is_deleted:
        raise HTTPException(status_code=404, detail='その記事は存在しません。')
    keys = Entry.fetch_all_sorted_keys()
    index = keys.index(entry.key)
    result = entry.to_dict()
    result['previous'] = keys[index - 1].get().to_tiny_dict() if index > 0 else None
    result['next'] = keys[index + 1].get().to_tiny_dict() if index < len(keys) - 1 else None
    redis_client.set(redis_key, json.dumps(result, default=str))
    return result


class NoteEntryModel(CamelModel):
    id: str
    title: str
    description: str
    thumbnail: str
    link: str
    published_at: str


@app.get('/api/note_entries/')
def fetch_note_entries() -> list[NoteEntryModel]:
    redis_key = 'note_entries'
    result_json = redis_client.get(redis_key)
    if result_json:
        logger.info(f'"redis": Getting value \'{redis_key}\'')
        return json.loads(result_json)
    feed = feedparser.parse(NOTE_RSS_URL)
    if feed.get('status') != 200:
        raise HTTPException(status_code=502, detail='Connection to Note failed.')
    data = [{
        'id': entry.id,
        'title': entry.title,
        'description': html_to_plain_text(entry.summary, skipped_link_text='続きをみる')[:100] + '...',
        'thumbnail': entry.media_thumbnail[0]['url'],
        'link': entry.link,
        'published_at': parsedate_to_datetime(entry.published).isoformat()
    } for entry in feed.entries[:3]]
    redis_client.set(redis_key, json.dumps(data, default=str), ex=60 * 60)  # 1 時間キャッシュ
    return data


class InquiryModel(CamelModel):
    name: str
    phone: str | None = ''
    email: str | None = ''
    body: str
    token: str = None


@app.post('/api/inquiry/')
def post_inquiry(inquiry: InquiryModel) -> None:
    session = requests.Session()
    adapter = requests.adapters.HTTPAdapter(max_retries=3)
    session.mount('http://', adapter)
    session.mount('https://', adapter)
    payload = {
        'secret': SECRET['recaptcha']['secret'],
        'response': inquiry.token
    }
    # reCAPTCHA v3 の verify（https://developers.google.com/recaptcha/docs/verify）
    response = session.post('https://www.google.com/recaptcha/api/siteverify', data=payload)
    if response.status_code != 200:
        logger.info(response.content)
        raise HTTPException(status_code=502, detail='Connection to Google reCAPTCHA failed.')
    result = response.json()
    logger.info(result)
    if not result['success'] or result['action'] != 'mnemonic':
        raise HTTPException(status_code=400)
    if result['score'] < 0.5:
        raise HTTPException(status_code=403, detail='リクエストは拒否されました。')
    payload = inquiry.model_dump(exclude={'token'})
    logger.info(payload)
    if os.getenv('GAE_INSTANCE', '') == '':
        send_inquiry_mail(InquiryModel(**payload))
        return
    parent = tasks_client.queue_path(project_name, tasks_location, 'send-inquiry-mail')
    task = {
        'app_engine_http_request': {
            'http_method': tasks_v2.HttpMethod.POST,
            'relative_uri': '/task/inquiry/send_mail/',
            'headers': {
                'Content-type': 'application/json'
            },
            'body': json.dumps(payload).encode()
        }
    }
    tasks_client.create_task(parent=parent, task=task)


def send_inquiry_mail(payload: InquiryModel) -> None:
    body = jinja_environment.get_template('email/inquiry.txt').render(payload)
    msg = MIMEText(body, 'plain', 'utf-8')
    msg['Subject'] = f'【Mnemonic】{payload.name} さんからのお問い合わせ'
    msg['From'] = 'somin@mnemonic.co.jp'
    msg['To'] = 'somin@mnemonic.co.jp'
    with smtplib.SMTP_SSL('smtp.gmail.com', 465, context=ssl.create_default_context()) as server:
        server.login('somin@mnemonic.co.jp', SECRET['gmail']['app_password'])
        errors = server.send_message(msg)
        if isinstance(errors, dict) and len(errors) > 0:
            logger.info(errors)
            raise HTTPException(status_code=500, detail='Failed to send inquiry mail.')


@app.post('/task/inquiry/send_mail/')
def post_send_inquiry_mail(payload: InquiryModel) -> None:
    send_inquiry_mail(payload)


def query_map(request: Request) -> dict[str, list[str]]:
    query: dict[str, list[str]] = {}
    for key, value in request.query_params.multi_items():
        query.setdefault(key, []).append(value)
    return query


def published_entry_for_seo(entry_id: int) -> dict | None:
    entry = Entry.get_by_id(entry_id)
    if not entry or not entry.is_published or entry.is_deleted:
        return None
    data = entry.to_dict()
    if data.get('date'):
        data['date'] = data['date'].isoformat()
    return data


@app.middleware('http')
async def redirect_www_host(request: Request, call_next):
    target = canonical_host_redirect(request.headers.get('host', ''), request.url.path, request.url.query)
    if target:
        return RedirectResponse(target, status_code=301)
    return await call_next(request)


@app.api_route('/robots.txt', methods=['GET', 'HEAD'])
def get_robots_txt() -> PlainTextResponse:
    return PlainTextResponse(robots_txt(), media_type='text/plain; charset=utf-8', headers={
        'Cache-Control': 'public, max-age=86400',
    })


@app.api_route('/sitemap.xml', methods=['GET', 'HEAD'])
def get_sitemap_xml() -> Response:
    entries = []
    for entry in Entry.query().filter(Entry.is_published == True, Entry.is_deleted == False).order(-Entry.date):
        item = {'id': entry.key.id()}
        stamp = entry.updated_at or entry.date
        if stamp:
            item['date'] = stamp.isoformat()
        entries.append(item)
    return Response(sitemap_xml(entries), media_type='application/xml; charset=utf-8', headers={
        'Cache-Control': 'public, max-age=3600',
    })


@app.api_route('/page/about', methods=['GET', 'HEAD'])
@app.api_route('/page/about/', methods=['GET', 'HEAD'])
def redirect_legacy_about() -> RedirectResponse:
    return RedirectResponse('/about', status_code=301)


@app.api_route('/lp', methods=['GET', 'HEAD'])
def redirect_lp() -> RedirectResponse:
    return RedirectResponse('/lp/', status_code=301)


def html_response(request: Request) -> HTMLResponse | RedirectResponse:
    if not index_html_available():
        raise HTTPException(status_code=503, detail='Frontend build is not available.')
    path = request.url.path
    redirect_to = legacy_redirect(path)
    if redirect_to:
        if request.url.query:
            redirect_to = f'{redirect_to}?{request.url.query}'
        return RedirectResponse(redirect_to, status_code=301)
    entry = None
    blog_match = re_blog_id(path)
    if blog_match:
        entry = published_entry_for_seo(blog_match)
    html = render_index_html(path, query_map(request), entry)
    headers = {
        'Cache-Control': 'public, max-age=600',
        'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
        'X-Frame-Options': 'DENY',
    }
    if path.startswith('/admin') or path.rstrip('/').endswith('/preview'):
        headers['X-Robots-Tag'] = 'noindex, nofollow'
    # 存在しない URL も 200 のまま返す（ソフト 404 を維持）
    return HTMLResponse(html, status_code=200, headers=headers)


def re_blog_id(path: str) -> int | None:
    normalized = path.rstrip('/') or '/'
    if normalized.startswith('/blog/') and normalized.count('/') == 2:
        maybe_id = normalized.split('/')[2]
        if maybe_id.isdigit():
            return int(maybe_id)
    return None


@app.api_route('/', methods=['GET', 'HEAD'], response_model=None)
def get_home(request: Request) -> HTMLResponse | RedirectResponse:
    return html_response(request)


@app.api_route('/{path:path}', methods=['GET', 'HEAD'], response_model=None)
def get_spa_page(path: str, request: Request) -> HTMLResponse | RedirectResponse:
    if path.startswith(('api/', 'admin/api/', 'task/')):
        raise HTTPException(status_code=404, detail='Not Found')
    return html_response(request)
