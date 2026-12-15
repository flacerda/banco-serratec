/**
 * Gera o PDF dos slides de cada aula (um slide por página, mesma aparência da projeção).
 * Cada slide sai com todos os "fragments" já revelados. Painéis .gb-over (que cobrem o slide)
 * ganham uma página extra logo depois do slide.
 *
 * Uso:  node slides/generate-pdf.js          → todas as aulas
 *       node slides/generate-pdf.js 3        → só a aula 3
 * Pré-requisito: node slides/build.js (gera slides/index.html)
 * Saída: slides/pdf/dayNN.pdf
 */
const puppeteer = require('../../../exercicios-online/node_modules/puppeteer-core');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const EDGE = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find((p) => fs.existsSync(p));

const dir = __dirname;
const outDir = path.join(dir, 'pdf');
const VIEW = { width: 1366, height: 768 };

(async () => {
  if (!EDGE) { console.error('Edge/Chrome não encontrado.'); process.exit(1); }
  const index = path.join(dir, 'index.html');
  if (!fs.existsSync(index)) { console.error('Rode antes: node slides/build.js'); process.exit(1); }
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox', '--allow-file-access-from-files'] });
  try {
    const probe = await browser.newPage();
    await probe.goto(pathToFileURL(index).href, { waitUntil: 'load' });
    const total = await probe.evaluate(() => document.querySelectorAll('.day-content').length);
    await probe.close();
    const only = process.argv[2] ? Number(process.argv[2]) : null;

    for (let n = 1; n <= total; n++) {
      if (only && n !== only) continue;
      const page = await browser.newPage();
      await page.setViewport(VIEW);
      await page.goto(pathToFileURL(index).href + '#day' + String(n).padStart(2, '0'), { waitUntil: 'networkidle0', timeout: 60000 });
      await page.evaluate(() => document.fonts.ready);
      await new Promise((r) => setTimeout(r, 1200)); // ajuste de zoom (fitAll) depois das imagens

      const dim = await page.evaluate(async () => {
        const slides = Array.from(document.querySelectorAll('#slide-container .slide'));
        const c = document.getElementById('slide-container').getBoundingClientRect();
        const w = Math.round(c.width), h = Math.round(c.height);
        const fundo = getComputedStyle(document.body).backgroundColor;
        const raiz = document.createElement('div');
        raiz.id = 'impressao';
        const mk = (s, mostrarOver) => {
          const pg = document.createElement('div');
          pg.className = 'pg';
          pg.style.cssText = `position:relative;width:${w}px;height:${h}px;overflow:hidden;page-break-after:always;break-after:page;background:${fundo}`;
          const k = s.cloneNode(true);
          k.classList.add('active');
          k.style.zoom = s.style.zoom;
          k.querySelectorAll('.fragment').forEach((f) => {
            if (f.classList.contains('gb-over')) f.classList.toggle('visible', mostrarOver);
            else f.classList.add('visible');
          });
          pg.appendChild(k);
          raiz.appendChild(pg);
        };
        for (const s of slides) {
          mk(s, false);
          if (s.querySelector('.gb-over')) mk(s, true);
        }
        // fotos grandes: reduz (máx. 1400 px de largura, JPEG 80%) para o PDF não ficar pesado
        raiz.querySelectorAll('img').forEach((im) => {
          if (!/\.jpe?g(\?|$)/i.test(im.getAttribute('src') || '')) return;
          const orig = Array.from(document.querySelectorAll('#slide-container img')).find((o) => o.getAttribute('src') === im.getAttribute('src'));
          if (!orig || !orig.naturalWidth) return;
          const k = Math.min(1, (im.classList.contains('bg-photo') ? 200 : 1400) / orig.naturalWidth); // bg-photo: já vai desfocada
          const c = document.createElement('canvas');
          c.width = Math.round(orig.naturalWidth * k); c.height = Math.round(orig.naturalHeight * k);
          c.getContext('2d').drawImage(orig, 0, 0, c.width, c.height);
          im.src = c.toDataURL('image/jpeg', 0.8);
        });
        // fotos usadas como fundo (background-image) também são reduzidas
        const carregar = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
        for (const el of raiz.querySelectorAll('*')) {
          const bg = getComputedStyle(el).backgroundImage;
          if (!bg || bg === 'none' || !/url\(/.test(bg)) continue;
          let novo = bg;
          for (const m of bg.matchAll(/url\(["']?([^"')]+\.jpe?g[^"')]*)["']?\)/gi)) {
            try {
              const i = await carregar(m[1]);
              const k = Math.min(1, 1400 / i.naturalWidth);
              const c = document.createElement('canvas');
              c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
              c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
              novo = novo.replace(m[0], 'url("' + c.toDataURL('image/jpeg', 0.8) + '")');
            } catch (e) {}
          }
          if (novo !== bg) el.style.backgroundImage = novo;
        }
        const st = document.createElement('style');
        st.textContent = `@page{size:${w}px ${h}px;margin:0} html,body{margin:0;padding:0;background:${fundo};height:auto!important;overflow:visible!important}
          body>*:not(#impressao){display:none!important} #impressao .bg-photo{filter:none!important} #impressao .hero-bg{filter:none!important;opacity:.62;animation:none!important;transform:none!important} #impressao .pg .slide{position:absolute!important;inset:0!important;height:auto!important;opacity:1!important;transform:none!important;page-break-after:auto!important;transition:none!important} #impressao .fragment{transition:none!important}`;
        document.head.appendChild(st);
        document.body.appendChild(raiz);
        return { w, h, paginas: raiz.children.length };
      });

      await page.emulateMediaType('screen'); // o CSS de impressao do deck poe body{color:black}: texto some no fundo escuro
      if (process.env.SHOT) { const el = await page.$$('.pg'); await el[Number(process.env.SHOT)].screenshot({ path: process.env.SHOTFILE }); }
      const arq = path.join(outDir, 'day' + String(n).padStart(2, '0') + '.pdf');
      await page.pdf({ path: arq, width: dim.w + 'px', height: dim.h + 'px', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 }, pageRanges: '' });
      console.log(`  ✅ aula ${n}: ${dim.paginas} páginas (${dim.w}x${dim.h}) → ${path.relative(dir, arq)} (${Math.round(fs.statSync(arq).size / 1024)} KB)`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
