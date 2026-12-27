// Work with the decimal values represented by these quantities, including small
// differences at capacity. A tolerance here could accept genuine overages.
export function decimalSum(values){
 const ordinary=values.reduce((sum,n)=>sum+n,0);
 if(!Number.isFinite(ordinary))return ordinary;
 if(values.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=Number.MAX_SAFE_INTEGER/values.length))return ordinary;
 const terms=values.map(n=>{
  const [mantissa,exponent='0']=String(n).split('e'),point=mantissa.indexOf('.');
  const places=point<0?0:mantissa.length-point-1;
  return [BigInt(mantissa.replace('.','')),Number(exponent)-places];
 });
 const exponent=Math.min(...terms.map(([,power])=>power));
 const units=terms.reduce((sum,[n,power])=>sum+n*10n**BigInt(power-exponent),0n);
 return Number(String(units)+'e'+exponent);
}
