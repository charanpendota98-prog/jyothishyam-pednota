/**
 * vastuEngineeringPlan.ts — Vastu + Engineering Building Plan Generator
 * --------------------------------------------------------------------------
 * Building type: G+0 (Single floor), G+1 (Ground + 1), G+2 (Ground + 2), G+3 (Ground + 3)
 * Road side: Which side the road is on (N, S, E, W, NE, NW, SE, SW)
 * Plot dimensions: Length × Width in feet
 * Room layouts per building type with Vastu-compliant positions
 * SVG floor plan generator with measurements (feet)
 * Name/numerology-based auspicious direction calculation
 *
 * Classical references: Manasara, Mayamata, Vishvakarma Prakasha, Samarangana Sutradhara
 */

import { DIK_INFO, DIK_BY_ID, type DikInfo } from './vastuShastraEngine.ts';

/* ========================================================================
 *  Types
 * ======================================================================== */

export type BuildingType = 'G+0' | 'G+1' | 'G+2' | 'G+3';

export interface RoomPlan {
  id: string;
  nameTe: string;
  nameEn: string;
  dik: DikInfo['id'];
  x: number; // feet from plot origin (south-west corner)
  y: number; // feet from plot origin
  width: number; // feet
  height: number; // feet
  floor: number; // 0 = ground, 1 = first, 2 = second, 3 = third
  vastuScore: number;
  adviceTe: string;
  color: string;
}

export interface FloorPlan {
  floor: number;
  rooms: RoomPlan[];
  totalAreaSqFt: number;
}

export interface EngineeringPlanResult {
  buildingType: BuildingType;
  plotLengthFt: number;
  plotWidthFt: number;
  plotAreaSqFt: number;
  roadSide: DikInfo['id'];
  roadSideTe: string;
  floors: FloorPlan[];
  totalBuiltUpAreaSqFt: number;
  vastuScore: number;
  verdictTe: string;
  doshasTe: string[];
  remediesTe: string[];
  roomCount: number;
  recommendationsTe: string[];
  nameDirectionsTe: { purposeTe: string; dikTe: string; dik: DikInfo['id'] }[];
}

/* ========================================================================
 *  Building Type Configurations
 * ======================================================================== */

const BUILDING_CONFIG: Record<BuildingType, { floors: number; maxRoomsPerFloor: number }> = {
  'G+0': { floors: 1, maxRoomsPerFloor: 4 },
  'G+1': { floors: 2, maxRoomsPerFloor: 5 },
  'G+2': { floors: 3, maxRoomsPerFloor: 6 },
  'G+3': { floors: 4, maxRoomsPerFloor: 7 },
};

/* Road side -> preferred entrance direction */
const ROAD_SIDE_ENTRANCE_DIK: Record<DikInfo['id'], DikInfo['id']> = {
  N: 'N',
  NE: 'NE',
  E: 'E',
  SE: 'E',
  S: 'S',
  SW: 'S',
  W: 'W',
  NW: 'N',
};

/* Room Vastu preferences */
type RoomPref = {
  ideal: DikInfo['id'];
  avoid: DikInfo['id'][];
  score: number;
};

const ROOM_VASTU_PREF: Record<string, RoomPref> = {
  Entrance: { ideal: 'NE', avoid: ['S', 'SW', 'SE'], score: 95 },
  'Living Room': { ideal: 'N', avoid: ['SW', 'S'], score: 90 },
  Kitchen: { ideal: 'SE', avoid: ['N', 'NE', 'SW'], score: 92 },
  'Pooja Room': { ideal: 'NE', avoid: ['S', 'SW', 'SE'], score: 98 },
  'Master Bedroom': { ideal: 'SW', avoid: ['NE', 'E'], score: 90 },
  Bedroom: { ideal: 'SW', avoid: ['NE', 'SE'], score: 85 },
  'Children Room': { ideal: 'W', avoid: ['SW', 'SE'], score: 80 },
  'Guest Room': { ideal: 'NW', avoid: ['NE', 'SW'], score: 80 },
  Toilet: { ideal: 'NW', avoid: ['NE', 'E', 'SE'], score: 70 },
  Bathroom: { ideal: 'NW', avoid: ['NE', 'E'], score: 75 },
  'Store Room': { ideal: 'SW', avoid: ['NE', 'N'], score: 75 },
  Study: { ideal: 'N', avoid: ['SW', 'SE'], score: 85 },
  Dining: { ideal: 'W', avoid: ['NE'], score: 80 },
  Staircase: { ideal: 'SW', avoid: ['NE', 'N', 'E'], score: 85 },
  'Car Parking': { ideal: 'NW', avoid: ['NE', 'N'], score: 80 },
  Verandah: { ideal: 'E', avoid: ['SW'], score: 75 },
};

/* ========================================================================
 *  Helper: Generate room plans for a floor
 * ======================================================================== */

function generateFloorRooms(
  buildingType: BuildingType,
  floor: number,
  plotLengthFt: number,
  plotWidthFt: number,
  roadSide: DikInfo['id'],
  nameDirections: { purposeTe: string; dikTe: string; dik: DikInfo['id'] }[],
): RoomPlan[] {
  const config = BUILDING_CONFIG[buildingType];
  const rooms: RoomPlan[] = [];
  const entranceDik = ROAD_SIDE_ENTRANCE_DIK[roadSide];

  const roomSizes: Record<string, { w: number; h: number }> = {
    Entrance: { w: 6, h: 8 },
    'Living Room': { w: 12, h: 14 },
    Kitchen: { w: 8, h: 10 },
    'Pooja Room': { w: 6, h: 6 },
    'Master Bedroom': { w: 12, h: 14 },
    Bedroom: { w: 10, h: 12 },
    'Children Room': { w: 10, h: 10 },
    'Guest Room': { w: 10, h: 10 },
    Toilet: { w: 5, h: 7 },
    Bathroom: { w: 5, h: 7 },
    'Store Room': { w: 6, h: 8 },
    Study: { w: 8, h: 10 },
    Dining: { w: 10, h: 10 },
    Staircase: { w: 6, h: 8 },
    'Car Parking': { w: 12, h: 14 },
    Verandah: { w: 6, h: Math.max(8, plotWidthFt * 0.8) },
  };

  const floorRoomPlan: string[][] = [
    ['Entrance', 'Verandah', 'Living Room', 'Kitchen', 'Dining', 'Pooja Room', 'Toilet', 'Car Parking'],
    ['Master Bedroom', 'Bedroom', 'Children Room', 'Study', 'Toilet', 'Bathroom'],
    ['Master Bedroom', 'Bedroom', 'Guest Room', 'Study', 'Toilet', 'Store Room'],
    ['Master Bedroom', 'Bedroom', 'Guest Room', 'Store Room', 'Toilet'],
  ];

  const selectedRooms = floorRoomPlan[Math.min(floor, 3)];
  const roomsToPlace = selectedRooms.slice(0, config.maxRoomsPerFloor);

  let cursorX = 2;
  let cursorY = 2;

  for (const roomName of roomsToPlace) {
    const size = roomSizes[roomName] ?? { w: 8, h: 8 };
    const pref = ROOM_VASTU_PREF[roomName];
    let bestDik = pref?.ideal ?? entranceDik;

    const nameMatch = nameDirections.find((n) => n.purposeTe.includes(roomName));
    if (nameMatch) bestDik = nameMatch.dik;

    let vastuScore = 85;
    if (pref && bestDik === pref.ideal) vastuScore = 95;
    if (pref && pref.avoid.includes(bestDik)) vastuScore = 60;

    const dikInfo = DIK_BY_ID[bestDik];

    rooms.push({
      id: `${roomName}-${floor}-${cursorX}-${cursorY}`,
      nameTe: roomName,
      nameEn: roomName,
      dik: bestDik,
      x: cursorX,
      y: cursorY,
      width: size.w,
      height: size.h,
      floor,
      vastuScore,
      adviceTe: `${dikInfo.nameTe} దిక్కులో ${roomName} ఉంచడం వాస్తుపరంగా ${vastuScore >= 90 ? 'అత్యుత్తమం' : vastuScore >= 80 ? 'మేలు' : 'సాధారణం'}.`,
      color: dikInfo.colorTe,
    });

    cursorX += size.w + 2;
    if (cursorX + size.w > plotWidthFt - 2) {
      cursorX = 2;
      cursorY += size.h + 2;
    }
    if (cursorY + size.h > plotLengthFt - 2) break;
  }

  return rooms;
}

/* ========================================================================
 *  Main Engineering Plan Generator
 * ======================================================================== */

export function generateEngineeringVastuPlan(params: {
  name: string;
  placeName: string;
  lat: number;
  lng: number;
  buildingType: BuildingType;
  plotLengthFt: number;
  plotWidthFt: number;
  roadSide: DikInfo['id'];
  nameDirectionsTe: { purposeTe: string; dikTe: string; dik: DikInfo['id'] }[];
}): EngineeringPlanResult {
  const { buildingType, plotLengthFt, plotWidthFt, roadSide, nameDirectionsTe } = params;
  const config = BUILDING_CONFIG[buildingType];
  const floors: FloorPlan[] = [];

  let totalBuiltUp = 0;
  let totalRooms = 0;
  let totalVastuScore = 0;
  let vastuCount = 0;

  for (let f = 0; f < config.floors; f++) {
    const rooms = generateFloorRooms(buildingType, f, plotLengthFt, plotWidthFt, roadSide, nameDirectionsTe);
    const floorArea = rooms.reduce((sum, r) => sum + r.width * r.height, 0);
    totalBuiltUp += floorArea;
    totalRooms += rooms.length;
    rooms.forEach((r) => { totalVastuScore += r.vastuScore; vastuCount++; });
    floors.push({
      floor: f,
      rooms,
      totalAreaSqFt: Math.round(floorArea),
    });
  }

  const vastuScore = vastuCount > 0 ? Math.round(totalVastuScore / vastuCount) : 75;
  const plotArea = plotLengthFt * plotWidthFt;

  const doshas: string[] = [];
  const remedies: string[] = [];
  const recommendations: string[] = [];

  const roadInfo = DIK_BY_ID[roadSide];
  if (roadSide === 'S' || roadSide === 'SW' || roadSide === 'SE') {
    doshas.push(`${roadInfo.nameTe} వైపు రోడ్డు — ద్వారాన్ని అక్కడ ఉంచకండి; తూర్పు/ఉత్తర ద్వారం ఏర్పాటు చేయండి.`);
    remedies.push('ప్రధాన ద్వారం ఈశాన్యం/తూర్పు వైపుకు మార్చండి.');
  }
  if (vastuScore < 70) {
    doshas.push('వాస్తు స్కోర్ తక్కువ — కొన్ని గదుల దిశను మార్చాలి.');
    remedies.push('నైరుతి మూలాన్ని భారీ వస్తువులతో నిల్వ చేయండి.');
  }
  if (plotLengthFt / plotWidthFt > 2) {
    doshas.push('స్థలం పొడవునా పొడవడాడు — నిర్మాణాన్ని రెండు విభాగాలుగా విభజించాలి.');
    recommendations.push('చతురస్రాకారంలో స్థలం ఉండేలా మార్చుకోవాలి.');
  }

  recommendations.push(`${buildingType} బిల్డింగ్ కోసం నైరుతి మూలాన్ని బలంగా ఉంచండి.`);
  recommendations.push('ప్రతి మ 휴대ను ఈశాన్యం/తూర్పు వైపు తెరిచి ఉంచండి.');
  recommendations.push('వంటగది ఆగ్నేయ మూలంలో ఉండేలా ప్లాన్ చేయండి.');

  let verdictTe = '';
  if (vastuScore >= 90) verdictTe = 'అత్యుత్తమం — ఈ స్థలం మరియు ప్లాన్ వాస్తుపరంగా చాలా బలం.';
  else if (vastuScore >= 75) verdictTe = 'మేలు — స Parrots సర్దుబాటుతో చాలా బలం.';
  else if (vastuScore >= 55) verdictTe = 'మధ్యమం — కొన్ని ముఖ్యమైన మార్పులు అవసరం.';
  else verdictTe = 'సౌభాగ్యం కాదు — నైరుతి & ఈశాన్యం సరిచేయాలి.';

  return {
    buildingType,
    plotLengthFt,
    plotWidthFt,
    plotAreaSqFt: Math.round(plotArea),
    roadSide,
    roadSideTe: roadInfo.nameTe,
    floors,
    totalBuiltUpAreaSqFt: Math.round(totalBuiltUp),
    vastuScore,
    verdictTe,
    doshasTe: doshas,
    remediesTe: remedies,
    roomCount: totalRooms,
    recommendationsTe: recommendations,
    nameDirectionsTe: nameDirectionsTe,
  };
}

/* ========================================================================
 *  SVG Floor Plan Generator (Engineering style with measurements)
 * ======================================================================== */

export function renderEngineeringPlanSVG(result: EngineeringPlanResult, lang: 'te' | 'en'): string {
  const { floors, plotLengthFt, plotWidthFt, buildingType } = result;
  const scale = 4; // pixels per foot
  const margin = 60;
  const svgW = plotWidthFt * scale + margin * 2;
  const svgH = plotLengthFt * scale + margin * 2 + 160;

  const groundFloor = floors.find((f) => f.floor === 0);
  const rooms = groundFloor?.rooms ?? [];

  const pt = (x: number, y: number) => ({
    x: margin + x * scale,
    y: margin + (plotLengthFt - y) * scale,
  });

  const roomRects = rooms.map((room) => {
    const p1 = pt(room.x, room.y + room.height);
    const p2 = pt(room.x + room.width, room.y);
    const dikInfo = DIK_BY_ID[room.dik];
    return `
      <rect x="${p1.x}" y="${p1.y}" width="${room.width * scale}" height="${room.height * scale}"
            fill="${room.color}" fillOpacity="0.25" stroke="${room.color}" strokeWidth="2" />
      <text x="${p1.x + room.width * scale / 2}" y="${p1.y + room.height * scale / 2 + 4}"
            textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="#EDE8E0" fontWeight="600">
        ${room.nameTe.length > 8 ? room.nameTe.slice(0, 7) + '…' : room.nameTe}
      </text>
      <text x="${p1.x + 2}" y="${p1.y + 14}" fontSize="9" fill="#C9A96E" fontFamily="monospace">
        ${room.width.toFixed(0)}′×${room.height.toFixed(0)}′
      </text>
    `;
  }).join('');

  const pSW = pt(0, plotLengthFt);
  const pNE = pt(plotWidthFt, 0);

  let roadX = (pSW.x + pNE.x) / 2;
  let roadY = pNE.y - 25;
  if (result.roadSide === 'E') roadX = pNE.x - 10;
  if (result.roadSide === 'W') roadX = pSW.x + 10;
  if (result.roadSide === 'S') roadY = pSW.y + 25;

  return `
    <svg width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${svgW}" height="${svgH}" fill="#0B1020" />
      <rect x="${pSW.x}" y="${pNE.y}" width="${plotWidthFt * scale}" height="${plotLengthFt * scale}"
            fill="none" stroke="#C9A96E" strokeWidth="3" strokeDasharray="8 4" />
      <text x="${roadX}" y="${roadY}" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#F4A261"
            stroke="#090C18" strokeWidth="2">
        ${lang === 'te' ? 'రోడ్డు:' : 'Road:'} ${result.roadSideTe}
      </text>
      ${roomRects}
      <text x="${margin}" y="${margin - 10}" fontSize="11" fill="#C9A96E" fontFamily="monospace">
        ${lang === 'te' ? 'పెదతి:' : 'Length:'} ${plotLengthFt.toFixed(0)}′ | ${lang === 'te' ? 'వెడల్పు:' : 'Width:'} ${plotWidthFt.toFixed(0)}′
      </text>
      <text x="${margin}" y="${margin + plotLengthFt * scale + 20}" fontSize="11" fill="#C9A96E" fontFamily="monospace">
        ${lang === 'te' ? 'అంతర్నిర్మిత వైశాల్యం:' : 'Built-up Area:'} ${result.totalBuiltUpAreaSqFt.toLocaleString()} sq.ft | ${lang === 'te' ? 'గదుల సంఖ్య:' : 'Rooms:'} ${result.roomCount}
      </text>
      <text x="${margin}" y="${margin + plotLengthFt * scale + 50}" fontSize="10" fill="#EDE8E0/60">
        ${lang === 'te' ? 'ప్రతి గది వాస్తు దిశతో reckoning చేయబడింది.' : 'Each room is planned with Vastu direction.'}
      </text>
    </svg>
  `;
}