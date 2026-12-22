/**
 * గ్రహ నైసర్గిక శుభ/పాప స్వభావం — బృహత్ పరాశర హోరా శాస్త్రం, గ్రహ గుణాధ్యాయం.
 *
 * • గురు, శుక్రులు నిత్య శుభులు.
 * • శుక్ల పక్ష చంద్రుడు శుభుడు, కృష్ణ పక్ష చంద్రుడు పాపుడు.
 * • బుధుడు — పాపుల సహవాసం (రవి/కుజ/శని, కృష్ణ పక్షం) శుభుల కంటే ఎక్కువైతే పాపుడు.
 * • సూర్యుడు, కుజుడు, శని, రాహు, కేతు పాపులు.
 */
import type { CompleteChartResult } from './ephemeris.ts';

export type GrahaNature = 'subha' | 'papa';

export function naturalGrahaNature(chart: CompleteChartResult): (id: string) => GrahaNature {
  const shuklaPaksha = chart.panchanga.tithi.number <= 15;
  const signOfPlanet = (id: string) => chart.planets.find((p) => p.id === id)?.d1Sign ?? -1;
  const mercuryMalefic = (() => {
    const msign = signOfPlanet('Mercury');
    const mal =
      ['Sun', 'Mars', 'Saturn'].filter((id) => signOfPlanet(id) === msign).length + (shuklaPaksha ? 0 : 1);
    const ben =
      ['Jupiter', 'Venus'].filter((id) => signOfPlanet(id) === msign).length + (shuklaPaksha ? 1 : 0);
    return mal > ben;
  })();
  return (id: string) => {
    if (id === 'Moon') return shuklaPaksha ? 'subha' : 'papa';
    if (id === 'Mercury') return mercuryMalefic ? 'papa' : 'subha';
    if (id === 'Jupiter' || id === 'Venus') return 'subha';
    return 'papa';
  };
}
