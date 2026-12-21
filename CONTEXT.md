# caseyjkelly.com

Casey Kelly-Ajbani's personal site: a handful of static pages about Casey's work, built once and served as plain files.

## Language

### Pages

**Page**:
A URL on the site with content of its own, such as Home, Projects or Contact. Each page is declared once, as a route (or, for a post, as a file), and published as its own HTML document.
_Avoid_: route (the code that declares a page), screen, view

**Post**:
A dated piece of writing by Casey, published as a page of its own and listed on the Writing page.
_Avoid_: article, blog post, entry

**Indexed page**:
A page that search engines may index, and so one the sitemap lists. Every page is indexed unless its own HTML tells search engines not to index it.
_Avoid_: public page, listed page

**Not-found page**:
What the site serves, with a "not found" status, for any URL that isn't a page. It is not itself a page: it has no URL of its own and is never indexed.
_Avoid_: 404 page, error page (the error page is what shows when a page breaks)

### Home

**Hero**:
All of Home's content: Casey's name, the tagline, the primary nav and the hero summary. It is set like a poster, with the name large on two lines above the mountains.
_Avoid_: banner, splash, landing, header

**Tagline**:
The terminal-style line under Casey's name that cycles through specialties one at a time.
_Avoid_: subtitle, typewriter, prompt

**Specialty**:
One kind of work Casey does, as the tagline names it: by outcome, never by technology ("accessible interfaces", not "React").
_Avoid_: skill, tech, stack

**Intro**:
The hero's opening animation. The burst spells Casey's name in stardust, the letters show over it, and the rest of the hero follows in turn while the mountains are traced in below. If it can't run, each part fades in on its own a moment later; with reduced motion, everything shows at once.
_Avoid_: entrance, reveal

**Burst**:
The sky's opening, when every star flies out from one point and lands in its place. On the home page it starts at Casey's name and sets the intro going; on every other page it starts mid-screen.
_Avoid_: explosion, big bang

**Stardust**:
The motes that fly out with the burst on the home page, settle on the letters of Casey's name, and drift off once the letters show.
_Avoid_: particles, dust

**Mountains**:
The Front Range along the foot of Home's sky, in front of the stars, with Denver's skyline at its feet and the last of the sunset behind it. The intro traces them in: a light runs out along the peaks from the middle of the page, the sunset and the ridges fill in behind it, and the city's windows come on. No sub-page has them.
_Avoid_: range, hills, backdrop, landscape

**Hero summary**:
The one-paragraph description of Casey in the hero, below the name.
_Avoid_: summary (on its own, that's a Project's), intro, bio, blurb

### Sub-pages

**Sub-page**:
Any page other than Home, such as Projects, Contact or a post.
_Avoid_: inner page, secondary page, subpage

**Sub-page shell**:
The look Projects and Contact share, and the not-found page and error page borrow: the dimmed sky behind, an arrow back to Home, and one heading that rises into place above centred content. Writing and posts are laid out for reading instead.
_Avoid_: layout, chrome, template, frame

**Error page**:
What shows in place of a page when that page breaks: a heading, a short message and a link back to Home. It borrows the sub-page shell, as the not-found page does.
_Avoid_: crash page, 500 page

### Projects

**Project**:
A piece of Casey's work shown on the Projects page. Every Project has a name, a description, a picture, the tools it's built with and its source; some also have a live site, a status or usage stats.
_Avoid_: portfolio item, work, app

**Project card**:
One Project as drawn on the Projects page. It is not the glowing frame around it, which the links on Contact share.
_Avoid_: card (on its own, that's the frame), tile

**Pitch**:
The one line under a Project's name that says what it is for, such as "Fantasy sports for Phish fans".
_Avoid_: tagline (that's the line the home page types out), subtitle

**Screenshot**:
The picture of a Project on its Project card. A Project that hasn't shipped may show a mockup in its place until it does.
_Avoid_: image, preview, thumbnail

**Live site**:
Where people can use a finished Project, apart from its source. Some Projects have none, such as this site or one still being built.
_Avoid_: demo, homepage, href

**Source**:
The public repository with a Project's code. Every Project has one.
_Avoid_: repo link, GitHub link

**Status**:
A short label, such as "Currently building", that marks a Project as unfinished. Any Project with a status is described as in progress.
_Avoid_: badge (that's how it's drawn), state

**Summary**:
The clause that stands for a Project in the Projects page's description in search results, such as "FantasyPhish, a fantasy game for Phish tours".
_Avoid_: blurb, description (that's the paragraph on the Project card)

### Casey

**Profile**:
The facts about Casey that the site states in more than one place: name, former name, job title, location, email and accounts. Page wording that mentions those facts, such as titles and descriptions, isn't part of it.
_Avoid_: bio, about, identity, person

**Account**:
A presence Casey has on another site, such as GitHub, LinkedIn or X, recorded in the profile. Search engines are told about every account, including ones no page shows.
_Avoid_: social, socials, profile link

**Former name**:
The name Casey worked under before (Casey Kelly), kept so searches for it still find the site.
_Avoid_: alias, alternate name, maiden name
