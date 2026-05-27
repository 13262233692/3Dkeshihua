const DEMO_MOLECULES = {
  ethanol: `HEADER    ETHANOL
ATOM      1  C1  ETH A   1       0.000   0.000   0.000  1.00  0.00           C
ATOM      2  C2  ETH A   1       1.520   0.000   0.000  1.00  0.00           C
ATOM      3  O   ETH A   1       2.220   1.280   0.000  1.00  0.00           O
ATOM      4  H1  ETH A   1      -0.360  -1.020   0.000  1.00  0.00           H
ATOM      5  H2  ETH A   1      -0.360   0.510   0.880  1.00  0.00           H
ATOM      6  H3  ETH A   1      -0.360   0.510  -0.880  1.00  0.00           H
ATOM      7  H4  ETH A   1       1.880  -0.510   0.880  1.00  0.00           H
ATOM      8  H5  ETH A   1       1.880  -0.510  -0.880  1.00  0.00           H
ATOM      9  H6  ETH A   1       3.180   1.280   0.000  1.00  0.00           H
CONECT    1    2    4    5    6
CONECT    2    1    3    7    8
CONECT    3    2    9
END
`,
  benzene: `HEADER    BENZENE
ATOM      1  C1  BEN A   1       1.400   0.000   0.000  1.00  0.00           C
ATOM      2  C2  BEN A   1       0.700   1.212   0.000  1.00  0.00           C
ATOM      3  C3  BEN A   1      -0.700   1.212   0.000  1.00  0.00           C
ATOM      4  C4  BEN A   1      -1.400   0.000   0.000  1.00  0.00           C
ATOM      5  C5  BEN A   1      -0.700  -1.212   0.000  1.00  0.00           C
ATOM      6  C6  BEN A   1       0.700  -1.212   0.000  1.00  0.00           C
ATOM      7  H1  BEN A   1       2.480   0.000   0.000  1.00  0.00           H
ATOM      8  H2  BEN A   1       1.240   2.148   0.000  1.00  0.00           H
ATOM      9  H3  BEN A   1      -1.240   2.148   0.000  1.00  0.00           H
ATOM     10  H4  BEN A   1      -2.480   0.000   0.000  1.00  0.00           H
ATOM     11  H5  BEN A   1      -1.240  -2.148   0.000  1.00  0.00           H
ATOM     12  H6  BEN A   1       1.240  -2.148   0.000  1.00  0.00           H
CONECT    1    2    6    7
CONECT    2    1    3    8
CONECT    3    2    4    9
CONECT    4    3    5   10
CONECT    5    4    6   11
CONECT    6    5    1   12
END
`
};

export { DEMO_MOLECULES };
