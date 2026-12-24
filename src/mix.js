export function acoustics(weather,water){
 const {rain=0,snow=0,dust=0,night=0}=weather;
 return {
  cutoff:Math.max(1450, (water?8300:6200)-rain*2400-snow*3300-dust*2000-night*800),
  delay:water?.135:.235,
  echo:(water?.085:.19)*(1-.68*snow-.38*rain)*(1+.18*night),
  pitch:1-.06*dust-.04*snow+.025*night
 };
}
export function shotGain(interval,count){
 return .56/(1+Math.min(9,count)*.14*Math.max(.2,1.35-interval*2));
}
