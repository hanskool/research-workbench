// Merge duplicate and overlapping text fragments on the same line for display only.
// Saved selections remain untouched, including the original PDF coordinates.
export function mergeHighlightRects(rects) {
  const merged=[];
  for (const input of [...rects].sort((a,b)=>a.y-b.y||a.x-b.x)) {
    if (![input.x,input.y,input.width,input.height].every(Number.isFinite)||input.width<=0||input.height<=0) continue;
    let r={...input};
    for (let i=0;i<merged.length;) {
      const m=merged[i],small=Math.min(r.height,m.height);
      const sameLine=Math.abs((r.y+r.height/2)-(m.y+m.height/2))<=small*.3;
      const overlap=r.x<=m.x+m.width+.0005&&m.x<=r.x+r.width+.0005;
      if (sameLine&&overlap) {
        const right=Math.max(r.x+r.width,m.x+m.width),bottom=Math.max(r.y+r.height,m.y+m.height);
        r={x:Math.min(r.x,m.x),y:Math.min(r.y,m.y),width:0,height:0};
        r.width=right-r.x;r.height=bottom-r.y;merged.splice(i,1);i=0;
      } else i++;
    }
    merged.push(r);
  }
  return merged.sort((a,b)=>a.y-b.y||a.x-b.x);
}
