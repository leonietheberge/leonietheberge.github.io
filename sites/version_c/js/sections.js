/**
 * sections.js — « Bonjour » (à propos, parcours, côté atelier), contact et pied de page.
 * Le texte vient de shared/js/lt.js ; seuls les titres et boutons sont dans copy.js.
 */
import { content, t, te, esc, ui, asset, imgTag, mailto, yearsLabel, projectBySlug } from '../../shared/js/lt.js';
import { c } from './copy.js';
import { D } from './doodles.js';

const ext = 'target="_blank" rel="noopener noreferrer"';

function cvItem(it) {
  const links = [
    ...(it.projects ?? []).map((slug) => projectBySlug(slug)).filter(Boolean)
      .map((p) => `<a class="pill" href="#/projet/${p.slug}">${te(c.see)} ${te(p.title)}${D.arrow()}</a>`),
    ...(it.url ? [`<a class="pill" href="${esc(it.url)}" ${ext}>${te(c.site)}${D.arrowOut()}</a>`] : []),
  ];
  return `
    <li>
      <span class="yrs">${esc(yearsLabel(it.years))}</span>
      <div>
        <b>${te(it.title)}</b>
        ${it.org ? `<span class="org">${te(it.org)}</span>` : ''}
        ${it.note ? `<p class="note">${te(it.note)}</p>` : ''}
        ${links.length ? `<div class="links">${links.join('')}</div>` : ''}
      </div>
    </li>`;
}

/** @param {Set<string>} open — accordéons ouverts (conservés d'un rendu à l'autre) */
export function aboutHTML(open) {
  const a = content.about, cv = content.cv, st = content.art.statement, mf = content.art.manifesto;
  const cvGroups = ['practice', 'education', 'awards', 'exhibitions'];
  const [firstPara, ...rest] = st.paragraphs;
  return `
    <h2 class="section-title" id="about-title">${te(c.aboutA)}<br><span class="it">${te(c.aboutB)}</span>${D.star()}</h2>
    <div class="about-grid">
      <div class="portrait-wrap">
        <figure class="photo">
          <span class="tape" aria-hidden="true"></span>
          ${imgTag(a.portrait.main, { sizes: '(max-width: 900px) 78vw, 430px', alt: t(c.portraitAlt) })}
          <figcaption><span>${esc(a.name)}</span><span>${te(a.location)}</span></figcaption>
        </figure>
        <div class="mini-portrait"><img src="${asset(a.portrait.alt.src)}" width="${a.portrait.alt.w}" height="${a.portrait.alt.h}" alt="${te(c.portraitAlt2)}" loading="lazy" decoding="async"></div>
      </div>
      <div class="about-text">
        ${a.presentation.map((p) => `<p class="lead">${te(p)}</p>`).join('')}
        <div class="bio">${a.bio.map((p) => `<p>${te(p)}</p>`).join('')}</div>
        <div class="about-actions">
          <a class="pill pill--accent" href="${asset(cv.pdf)}" ${ext}>${te(ui.cvPdf)} · ${te(cv.pdfDate)}${D.arrowOut()}</a>
          <a class="pill" href="#contact">${te(ui.contact)}${D.arrowDown()}</a>
        </div>
      </div>
    </div>

    <div class="quote">
      <p class="kicker">${D.spark3()}<span>${te(c.designView)}</span></p>
      <blockquote class="q">${te(a.statement)}</blockquote>
    </div>

    <div class="cv-wrap">
      <h3 class="sub-title">${te(c.path)}</h3>
      <div class="cv-grid">
        ${cvGroups.map((k) => `
        <details class="cv" data-k="${k}"${open.has(k) ? ' open' : ''}>
          <summary><span>${te(ui[k])}</span><sup>${cv[k].length}</sup>${D.plus()}</summary>
          <ul>${cv[k].map(cvItem).join('')}</ul>
        </details>`).join('')}
      </div>
    </div>

    <div class="studio">
      <div class="studio-head">
        <p class="kicker">${D.loop()}<span>${te(c.studio)}</span></p>
        <h3 class="sub-title">${te(st.title)}</h3>
        <p class="studio-quote"><span class="q">${te(st.quote)}</span>${D.squiggle()}</p>
        <a class="pill pill--accent" href="#projets" data-act="see-art">${te(c.seeArt)}<sup>${content.art.series.reduce((n, s) => n + s.works.length, 0)}</sup>${D.arrow()}</a>
      </div>
      <div class="studio-text">
        <div class="prose">
          <p>${te(firstPara)}</p>
          <details class="more" data-k="statement"${open.has('statement') ? ' open' : ''}>
            <summary class="pill">${te(c.readOn)}${D.plus()}</summary>
            ${rest.map((p) => `<p>${te(p)}</p>`).join('')}
          </details>
        </div>
        <details class="manifesto" data-k="manifesto"${open.has('manifesto') ? ' open' : ''}>
          <summary><span>${te(mf.title)}</span><small>${te(mf.subtitle)}</small>${D.plus()}</summary>
          <div class="prose">
            ${mf.paragraphs.map((p) => `<p>${te(p)}</p>`).join('')}
            <p class="signatories" aria-label="${te(c.signed)}">${mf.signatories.map((s) => `<span>${esc(s)}</span>`).join('')}</p>
          </div>
        </details>
      </div>
    </div>`;
}

export function contactHTML() {
  const a = content.about;
  const chars = [...a.email].map((ch, i) => `<span class="ch" style="--i:${i}">${esc(ch)}</span>`).join('');
  return `
    <h2 class="section-title" id="contact-title">${te(c.contactA)}<br><span class="it">${te(c.contactB)}</span></h2>
    <div class="mail-row">
      <a class="mail" href="${mailto()}" aria-label="${te(c.writeTo)} ${esc(a.email)}"><span aria-hidden="true">${chars}</span></a>
      <button type="button" class="pill" data-act="copy-mail">${te(c.copyMail)}</button>
    </div>
    <div class="contact-links">
      <a class="pill" href="${esc(a.links.linkedin)}" ${ext}>LinkedIn${D.arrowOut()}</a>
      <a class="pill" href="${esc(a.links.facebook)}" ${ext}>${te(c.facebook)}${D.arrowOut()}</a>
      <a class="pill" href="${asset(content.cv.pdf)}" ${ext}>${te(ui.cvPdf)}${D.arrowOut()}</a>
    </div>
    <p class="where">${D.pin()}<span>${te(a.location)}</span><small>${te(a.coords)}</small></p>`;
}

export function footHTML() {
  return `
    <span>© ${new Date().getFullYear()} ${esc(content.about.name)}</span>
    <span>${te(c.proto)}</span>
    <a href="#top">${te(c.toTop)}</a>`;
}
