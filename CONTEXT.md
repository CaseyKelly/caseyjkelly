# caseyjkelly.com

Casey Kelly-Ajbani's personal site: a handful of static pages about Casey's work, built once and served as plain files.

## Language

### Pages

**Page**:
A URL on the site with content of its own, such as Home, Projects or Contact. Each page is declared once, as a route, and published as its own HTML document.
_Avoid_: route (the code that declares a page), screen, view

**Indexed page**:
A page that search engines may index, and so one the sitemap lists. Every page is indexed unless its own HTML tells search engines not to index it.
_Avoid_: public page, listed page

**Not-found page**:
What the site serves, with a "not found" status, for any URL that isn't a page. It is not itself a page: it has no URL of its own and is never indexed.
_Avoid_: 404 page, error page (the error page is what shows when a page breaks)
