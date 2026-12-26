/**
 * Vyre's head, drawn by hand from each side. # is the outline, a to e the hair from dark to light, r
 * and s the shaved sides, S t u v w skin from light to dark, k brows, W and B the eyes.
 */
export interface Head {
	/** The pixel that sits on the neck. */
	neck: [x: number, y: number];
	rows: string[];
}

const head = (x: number, y: number, art: string): Head => ({
	neck: [x, y],
	rows: art.trim().split("\n"),
});

export const HEADS = {
	s: head(
		9.5,
		17,
		`
......####.###......
....##cdd##dc#.##...
...#bdeedcdedb#cb#..
..#bcdeddbdeedbdcb#.
..#acdedcbcdeddccb#.
.#abcddcabbcdedcbba#
.#abccdbaabacddbcba#
.#sbacbaSSaabcbaabr#
.#ssabaSSSSSaabatrr#
.#rsaaSSSSSSSSaatrr#
.#rsuSSSSSSSSSStusr#
.#rskkSSSSSSSSkkusr#
.#tutSkkSSSSkkSutut#
.#vtSWBkSSSSkBWSuuv#
..#uSSWBSSSSBWSSuu#.
..##SSSSStuSSSStu##.
...#tSSSSSSSSSStu#..
....#tSSSuuuSSuv#...
.....#uSSSSSStv#....
......##uuvvv##.....`,
	),
	se: head(
		12,
		17,
		`
.......#####.##......
....###ccdd##dc#.....
..##bbcdeedcded#c#...
.#bcdddeddcddeedbc#..
#abbccdeeddcdeddcb#..
.##abbcdeedcbdedcb#..
#abbbbccdddcbacdcba#.
.##aabbbcccbaSabcba#.
..#rraabbbaatSSSabb#.
..#rsssaabatSSSSSSa#.
..#rrsssauvtSSSSSSS#.
..#rrrsstuvkkSSSSkk#.
...#rrsutuvtSkkSSkS#.
...#rrsutwuSkBWSSBk#.
....#rr#uvuSSSWSSSS#.
.....##.#uuSSSSStS##.
........#vutSSSSSS#..
........#vuutSSuu#...
.........#vuutSSS#...
..........##uuu##....`,
	),
	e: head(
		11.5,
		17,
		`
.......######.##.....
....###bccdde##d#....
..##bbccdeeddeddc#...
.#bbcddeeeddcdeedb#..
#abccdddeddccdddec#..
.##abbbcddeeddccdcb#.
#abbbbbbccdddcbaacb#.
.##aaabbbbbccbaSSab#.
..#rraaabbbbbatSSSa#.
..#rssssaaaaauSSSSS#.
..#rrsssssuttuSSSSS#.
...#rrssstuvtuSkkkk#.
...#rrsssuwvtuSSkk#..
....#rrsstuvtuSSBW##.
....#rr##uuuuSSSBWS#.
.....##.#vvuuSSSSSS#.
........#vvuutSSSS#..
........#vvuuttSuu#..
.........#vvuuSSS#...
..........##uuu##....`,
	),
	ne: head(
		9,
		16,
		`
......######.##......
...###ccdde##dc#.....
.##bccddeeddcded#....
#abccddeedddceedc#...
#abbcdddeedccdddcb#..
#aabbccdddeddccddb#..
.#aabbbccdddcbccdc#..
.#aaabbbbcccbbbbcb#..
.#raaabbbbbbabbbba#..
.#rraaaabbbaaabaab#..
.#rrssaaaaaasssaua#..
.#rrsssssssssssuvS#..
.#rrrsssssssssstwu#..
..#rrrssssssssruvt#..
..#rrrrssssssrr#u#...
...#rrrrrssrrr##.....
....##rrrrrr#........`,
	),
	n: head(
		9.5,
		16,
		`
.......###.###......
....###cdd#dcc##....
...#bcddeddeddcb#...
..#bcddeeddeeddcb#..
.#abcddedccdeddcba#.
.#abccddcbbcddccba#.
.#aabccdbbabccccba#.
.#aabbccbaabbcbbaa#.
.#raabbbbaabbbbaar#.
.#rraaabbaabbaaarr#.
#urrssaabaabaassrru#
#vrrsssaaaaasssrrvv#
.#urrssssasssssrru#.
..#rrrssssssssrrr#..
..#rrrrssssssrrrr#..
...#rrrrrrrrrrrr#...
....##rrrrrrrr##....`,
	),
};
