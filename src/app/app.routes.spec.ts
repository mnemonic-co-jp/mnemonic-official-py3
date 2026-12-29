import { routes } from './app.routes';
import { WorksComponent } from './works/works.component';

describe('routes', () => {
  it('registers the works page under the public layout', () => {
    const publicLayout = routes.find((route) => route.path === '' && route.children);
    const worksRoute = publicLayout?.children?.find((route) => route.path === 'works');

    expect(worksRoute?.component).toBe(WorksComponent);
  });
});
