// ISO 3166 alpha-3 -> numeric (world-atlas feature ids)
export const ISO_NUM: Record<string, string> = {
  ITA: '380', USA: '840', CAN: '124', IDN: '360', ROU: '642', ARE: '784', CHN: '156', JPN: '392', GBR: '826', ESP: '724',
  FRA: '250', BEL: '056', AUS: '036', URY: '858', BRA: '076', IND: '356', NLD: '528', EGY: '818', SAU: '682', GRE: '300',
  TUR: '792', THA: '764', SRB: '688', CZE: '203', AUT: '040', RUS: '643', IRN: '364', KWT: '414', MEX: '484', CHE: '756',
  DEU: '276', PRT: '620', QAT: '634',
}
export const NUM_ISO: Record<string, string> = Object.fromEntries(Object.entries(ISO_NUM).map(([a, n]) => [n, a]))
