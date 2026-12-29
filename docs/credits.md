# Artwork and type

The [Pory Atlas art register](https://github.com/poryatlas/poryatlas/blob/fd65c8c0832ef86fd9b7f7397616969817ee696d/docs/ARTWORK.md) records the foregrounds, generated backgrounds and source artwork. The site preserves the full compositions. The day and night headers are WebP encodings of the profile PNGs at 2172 × 724. The project emblems match the SVGs on the profile. Alola supplies both fan emblems, both banners and the two palette studies from the revision linked below. The navigation seal redraws the four-point star and waves. Release marks use new SVG paths.

The [activity chart](../scripts/activity-chart.mjs) draws its mountains, birds, lighthouse and sky directly in SVG. The foreground ridge and project rows use public commit counts. Titles and links on the activity page come from the same repositories. The Chinese charts embed a [Noto Sans SC subset](../src/chart-sc.woff2) and its [license](../public/fonts/noto-sc-OFL.txt). To regenerate the subset with FontTools and Brotli, run the following command from the site root.

```sh
pyftsubset public/fonts/noto-sc-400.woff2 --text='次提交个活跃日不含合并' --flavor=woff2 --output-file=src/chart-sc.woff2
```

| Project | Artwork source |
| --- | --- |
| LapraShift | [Lapras and a lighthouse](https://github.com/poryatlas/laprashift/blob/142fb215592d230b96b811382fd06ca2476bfd94/docs/assets/laprashift-banner.webp) |
| Hoopa | [A ring over the dunes](https://github.com/poryatlas/Hoopa/blob/86010e6b3df958b709562551be5e33b254f34b1d/assets/banner.webp) |
| Azalea.nvim | [Slowpoke by the well](https://github.com/poryatlas/azalea.nvim/blob/1f80ebcd6a08d7d291711929c9502b2453bbfafe/assets/banner.webp) |
| Devon.nvim | [Beldum over the roof](https://github.com/poryatlas/devon.nvim/blob/96bc178436918600cd853c7e6a6349367cf75342/assets/banner.webp) |
| Alola | [Sun and Moon fan dance, folding fan emblems and Lua samples](https://github.com/poryatlas/alola/blob/49f011e2fcd25ead680ebcd796124073346e73c2/docs/credits.md) |
| Sheba | [Munchlax on the teleport pad](https://github.com/poryatlas/sheba/blob/268dfd74d17b38eb6da36c9c1571f70d59a9ac7f/assets/banner.webp) |

This is personal fan artwork. Pokémon and Fate/Grand Order characters and names belong to their respective rights holders. No endorsement or license for third-party work is implied. The project has no selected code license.

Self-hosted Fontsource files are distributed with their original SIL Open Font License texts for [Newsreader](../public/fonts/newsreader-OFL.txt), [Figtree](../public/fonts/figtree-OFL.txt), [IBM Plex Mono](../public/fonts/ibm-plex-mono-OFL.txt) and [Noto Sans SC](../public/fonts/noto-sc-OFL.txt). The build uses [Marked](https://github.com/markedjs/marked) for Markdown. Release names, dates and links come from the linked projects' public GitHub Releases.
