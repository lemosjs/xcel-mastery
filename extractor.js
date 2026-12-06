/* Runs in XCEL's isolated content-script world, including nested course frames. */
globalThis.XcelExtractor = (() => {
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
  function extract(doc) {
    const radios = [...doc.querySelectorAll('input[type="radio"][id^="artisan-answer-"]')];
    if (radios.length < 2) return null;
    const selected = radios.find(r => r.checked) || radios.find(r => doc.getElementById(r.id+'-feedback')?.classList.contains('incorrect'));
    const marker = r => doc.getElementById(`${r.id}-feedback`);
    const description = e => clean([e?.getAttribute('aria-label'), e?.getAttribute('title'), e?.textContent].filter(Boolean).join(' '));
    const correct = radios.find(r => /^correct answer\b/i.test(description(marker(r))));
    if (!selected || !correct) return null;
    const choiceText = r => {
      const labels = [...(r.labels || [])].map(l => l.textContent).join(' ');
      const row = r.closest('li') || r.parentElement;
      const copy = row.cloneNode(true);
      copy.querySelectorAll('[id$="-feedback"], input, button').forEach(e => e.remove());
      return clean(labels || r.getAttribute('aria-label') || copy.textContent).replace(/^[A-Z][.)]\s+/, '');
    };
    const choices = radios.map(r => ({id: r.id, text: choiceText(r)}));
    if (choices.some(c => !c.text)) return null;
    const card = radios[0].closest('.artisan-question');
    if (card) {
      const prompt = clean(card.querySelector('.artisan-question-text')?.textContent);
      const feedback = card.querySelector('.artisan-question-feedback');
      const explanation = clean(feedback?.textContent);
      const wrong = selected !== correct;
      if (!prompt || !explanation || !radios.every(r=>card.contains(r)) ||
          !feedback.classList.contains(wrong ? 'incorrect' : 'correct') ||
          (wrong && !/^incorrect answer/i.test(description(marker(selected))))) return null;
      return {prompt,choices,correctId:correct.id,selectedId:selected.id,explanation,wrong};
    }
    const list = radios[0].closest('ol, ul, [role="list"], [role="radiogroup"]');
    let root = list?.parentElement || radios[0].parentElement;
    while (root && !radios.every(r => root.contains(r))) root = root.parentElement;
    if (!root) return null;
    const range = doc.createRange();
    const heading = [...root.querySelectorAll('h1,h2,h3')].find(h => /multiple choice/i.test(h.textContent));
    range.selectNodeContents(root);
    if (heading) range.setStartAfter(heading);
    range.setEndBefore(list || radios[0]);
    let prompt = clean(range.toString()).replace(/^Multiple Choice\s*/i, '');
    // Some layouts wrap the heading and question in a separate sibling container.
    if (!prompt && root.parentElement) {
      const previous = root.previousElementSibling;
      prompt = clean(previous?.textContent).replace(/^Multiple Choice\s*/i, '');
    }
    const all = [...root.querySelectorAll('*')];
    const feedback = all.filter(e => /^(Incorrect|Correct)[.!\s]/i.test(clean(e.textContent)) && !e.querySelector('input') && ![...e.children].some(c => /^(Incorrect|Correct)[.!\s]/i.test(clean(c.textContent))));
    const explanation = clean(feedback.map(e => e.textContent).join(' '));
    if (!prompt || prompt.length > 4000 || !explanation) return null;
    return {prompt, choices, correctId: correct.id, selectedId: selected.id, explanation, wrong: selected.id !== correct.id};
  }
  return {extract, clean};
})();
