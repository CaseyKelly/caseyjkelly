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

### Sub-pages

**Sub-page**:
Any page other than Home, such as Projects or Contact. Every sub-page sits in the sub-page shell; Home has a look of its own and is not a sub-page.
_Avoid_: inner page, secondary page, subpage

**Sub-page shell**:
The look every sub-page shares, and the not-found page and error page borrow: the dimmed sky behind, an arrow back to Home, and one heading that rises into place above the content.
_Avoid_: layout, chrome, template, frame

**Error page**:
What shows in place of a page when that page breaks: a heading, a short message and a link back to Home. It borrows the sub-page shell, as the not-found page does.
_Avoid_: crash page, 500 page
