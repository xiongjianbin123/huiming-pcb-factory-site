export function sampleFlowPath(points:readonly (readonly number[])[], progress:number):[number,number,number] {
 if(points.length===0)return [0,0,0];if(points.length===1)return [...points[0]] as [number,number,number];
 const spans=points.slice(1).map((p,i)=>Math.hypot(...p.map((v,j)=>v-points[i][j]))),total=spans.reduce((a,b)=>a+b,0);
 let remaining=((progress%1)+1)%1*total;
 for(let i=0;i<spans.length;i++){if(remaining<=spans[i]||i===spans.length-1){const t=spans[i]>0?remaining/spans[i]:0;return points[i].map((v,j)=>v+(points[i+1][j]-v)*t) as [number,number,number];}remaining-=spans[i];}
 return [...points[0]] as [number,number,number];
}
