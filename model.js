export const DAY = 86400000;
export function review(question, correct, now = Date.now()) {
  const streak = correct ? (question.streak || 0) + 1 : 0;
  const interval = correct ? (streak < 3 ? 0 : Math.min(30, 2 ** (streak - 3))) : 0;
  return {...question, streak, reviews:(question.reviews || 0)+1, practiceWrong:(question.practiceWrong || 0)+(correct?0:1), mastered:streak>=3, dueAt: now + interval * DAY, lastReviewed:now};
}
export function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let i=copy.length-1;i>0;i--) {const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
  return copy;
}
export function validItem(q) {
  return q && typeof q.prompt==='string' && q.prompt.length>0 && q.prompt.length<=4000 && typeof q.explanation==='string' && q.explanation.length<=16000 && Array.isArray(q.choices) && q.choices.length>=2 && q.choices.length<=12 && q.choices.every(c=>typeof c.id==='string' && typeof c.text==='string' && c.text.length>0 && c.text.length<=4000) && new Set(q.choices.map(c=>c.id)).size===q.choices.length && q.choices.some(c=>c.id===q.correctId);
}
