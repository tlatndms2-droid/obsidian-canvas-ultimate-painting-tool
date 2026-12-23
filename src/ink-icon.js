'use strict';
const {addIcon}=require('obsidian');
const ink='<path d="M3 17C5 7 9 5 10.5 8.5S7 18 11 18s4.500-11 7-11 1.500 5 3 7"/>';
// 사선 둘레를 비운 같은 선이다. mask는 같은 ID가 숨은 탭에 먼저 있으면 그려지지 않아, 끊은 경로를 직접 적었다.
const cutInk='<path d="M3 17C3.6 13.97 4.39 11.68 5.24 10.05M9.8 14.61C9.25 16.52 9.02 18 11 18C11.59 18 12.1 17.76 12.55 17.36M15.63 10.82C16.33 8.73 17.01 7 18 7C20.5 7 19.5 12 21 14"/><path d="M3 3l18 18"/>';
// addIcon의 viewBox는 100 단위라 24 단위 그림을 늘린다.
const icon=paths=>`<g transform="scale(${100/24})" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</g>`;
addIcon('cdt-ink',icon(ink));
addIcon('cdt-ink-off',icon(cutInk));
module.exports={inkIcon:hidden=>hidden?'cdt-ink-off':'cdt-ink'};
