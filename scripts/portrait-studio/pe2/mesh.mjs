// Piecewise-affine image registration. Coordinates in the native, unmirrored
// 360x480 portrait, independent of the displayed canvas size.
export function affine(a,b,c,A,B,C) {
  const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
  const d=ux*vy-uy*vx;
  if(Math.abs(d)<1e-8) throw new Error('Degenerate source triangle');
  const Ux=B[0]-A[0],Uy=B[1]-A[1],Vx=C[0]-A[0],Vy=C[1]-A[1];
  const m=(Ux*vy-Vx*uy)/d,n=(Uy*vy-Vy*uy)/d,p=(Vx*ux-Ux*vx)/d,q=(Vy*ux-Uy*vx)/d;
  return [m,n,p,q,A[0]-m*a[0]-p*a[1],A[1]-n*a[0]-q*a[1]];
}
export function triangleArea([a,b,c]) {
  return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
}
export const TRIANGLES=[[0,1,4],[0,4,3],[1,2,5],[1,5,4],[3,4,7],[3,7,6],[4,5,8],[4,8,7]];
export function validMesh(points) {
  return points.length===9 && points.every(p=>p.length===2&&p.every(Number.isFinite)) &&
    TRIANGLES.every(t=>triangleArea(t.map(i=>points[i]))>1);
}
// Draw each affine patch on the same destination canvas. Half-pixel expansion
// prevents anti-aliased cracks between opaque patches; alpha is composited once
// per layer by the caller onto a separate portrait canvas.
export function drawWarp(ctx,img,source,target) {
  if(!validMesh(source)||!validMesh(target))throw new Error('Folded or invalid mesh');
  for(const tri of TRIANGLES){
    const s=tri.map(i=>source[i]),t=tri.map(i=>target[i]);
    const m=affine(...s,...t);
    const mid=[t.reduce((n,p)=>n+p[0],0)/3,t.reduce((n,p)=>n+p[1],0)/3];
    ctx.save();ctx.beginPath();
    for(let k=0;k<3;k++){
      const p=t[k],vx=p[0]-mid[0],vy=p[1]-mid[1],l=Math.hypot(vx,vy)||1;
      const x=p[0]+.45*vx/l,y=p[1]+.45*vy/l;
      k?ctx.lineTo(x,y):ctx.moveTo(x,y);
    }
    ctx.closePath();ctx.clip();ctx.transform(...m);ctx.drawImage(img,0,0);ctx.restore();
  }
}
export const mapPoint=(m,p)=>[m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]];
