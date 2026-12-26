# Design notes

**Subject.** How a first name spread across Brazil. **Audience.** Anyone with a name, most of them on a phone, sent here by a
friend. **Primary job.** Type a name, see its map and its decades, send it to someone.

The vernacular is the lettering of Amazon boats: heavy slab capitals cut in two colours at the waist, with a hard shadow, on a
white hull with painted stripes. Boats carry names from place to place, and so does this page.

## Tokens

| Name   | Hex       | Role                                                      |
| ------ | --------- | --------------------------------------------------------- |
| Hull   | `#FFFFFF` | the top of the page and the map                           |
| River  | `#EDF5F7` | below the waterline                                       |
| Deep   | `#0B4A66` | the most common on the map, the chosen decade, links      |
| Night  | `#10272F` | text                                                      |
| Red    | `#D3222A` | upper half of the letters, a stripe, and "behind"         |
| Yellow | `#FFC01F` | the shadow of the letters and a stripe; never behind text |

**Type.** Alfa Slab One only for the painted name and the wordmark. Schibsted Grotesk for everything else.

## Layout

```
brnames                                      PT EN
G A B R I E L                <- the input is the hull lettering
== red == yellow == deep ==
~~~~~~~~~~~~ waterline ~~~~~~~~~~~~
[ map of Brazil ]   | 932,449 people. Most common ...
                    | [bars by decade = the control ]
                    | state in detail
Where names arrive first  [ map, years ahead or behind ]
```

One column on phones: name, map, decades, words.

## Principles

- The painted name is the memorable thing, and it is the form field. Everything under the waterline is quiet.
- The bars of the country are the control of the map: one object, two jobs.
- Motion only when asked: "Play" walks through the decades. Colours fade between them, unless motion is reduced.
- Numbers first, in short sentences. Limits are stated once, near the source.
