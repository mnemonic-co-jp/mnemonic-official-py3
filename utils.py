from html.parser import HTMLParser

BLOCK_TAGS = {'p', 'div', 'br', 'li', 'h1', 'h2', 'h3', 'h4', 'tr'}


class HTMLTextExtractor(HTMLParser):
    def __init__(self, skipped_link_text: str | None = None, block_tags: set[str] | None = None):
        super().__init__(convert_charrefs=True)
        self.skipped_link_text = skipped_link_text
        self.block_tags = BLOCK_TAGS | (block_tags or set())
        self.chunks: list[str] = []
        self.anchor_depth = 0
        self.anchor_chunks: list[str] = []

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            if self.anchor_depth == 0:
                self.anchor_chunks = []
            self.anchor_depth += 1
            return
        if self.anchor_depth == 0 and tag in self.block_tags:
            self.chunks.append('\n')

    def handle_endtag(self, tag):
        if tag == 'a' and self.anchor_depth:
            self.anchor_depth -= 1
            if self.anchor_depth == 0:
                text = ''.join(self.anchor_chunks)
                if not self.skipped_link_text or text.strip() != self.skipped_link_text:
                    self.chunks.append(text)
                self.anchor_chunks = []
            return
        if self.anchor_depth == 0 and tag in self.block_tags and tag != 'br':
            self.chunks.append('\n')

    def handle_data(self, data):
        if self.anchor_depth:
            self.anchor_chunks.append(data)
        else:
            self.chunks.append(data)

    def get_text(self) -> str:
        lines = [' '.join(line.split()) for line in ''.join(self.chunks).splitlines()]
        return '\n'.join(line for line in lines if line)


def html_to_plain_text(value: str, skipped_link_text: str | None = None, block_tags: set[str] | None = None) -> str:
    parser = HTMLTextExtractor(skipped_link_text, block_tags)
    parser.feed(value)
    parser.close()
    return parser.get_text()
