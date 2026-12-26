# Design notes

**Subject.** How a first name spread across Brazil. **Audience.** Anyone with a name, most of them on a phone, sent here by a
friend. **Primary job.** Type a name, see its map and its decades, send it to someone.

The image is a passenger boat of the Amazon. Their names are painted on the hull in heavy slab capitals, cut in two colours at the
waist, with a hard shadow. Boats carry names from place to place, and so does this page: the visitor's name is painted while it is
typed, and the boat arrives with it.

## Tokens

| Name   | Hex                    | Role                                                   |
| ------ | ---------------------- | ------------------------------------------------------ |
| Sky    | `#CFE5EE` to `#FDECCF` | dawn behind the boat                                   |
| River  | `#EDF5F7`              | the page below the water                               |
| Deep   | `#0B4A66`              | water, the most common on the map, the chosen decade   |
| Night  | `#10272F`              | text                                                   |
| Red    | `#D3222A`              | upper half of the letters, stripes, and "behind"       |
| Yellow | `#FFC01F`              | the shadow of the letters and a stripe, never for text |

**Picture.** `src/river-bank.webp`, the bank of the river at dawn, was generated with an image model for this page. It is cut where
the water begins, because the waves are drawn in CSS. The upper left stays empty for the title and the field.

**Type.** Alfa Slab One only for the painted name and the wordmark. Schibsted Grotesk for everything else.

## Layout

```
brnames                                          PT EN
The map of your name        ________________
Type a name                |_|__|__|__|__|__\\__
[ e.g. Maria   ] [ Show ]  \\  Y O U R  N A M E  /
Or see Maria Raimundo ...  ~\\_________________/~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
[ map of Brazil ]           | [ bars by decade = the control ]
                            | 932,449 people. Most common ...
Took off in 1962            [ curve by year ]
Names of the year you were born [ year ] Amarildo 39x ...
Where names arrive first    [ map, years ahead or behind ]
```

One column on phones: field, boat, map, decades, words.

## Principles

- The field looks like a field and starts empty. The boat is a picture, never the control.
- The boat is the memorable thing. Everything under the water is quiet.
- The bars of the country are the control of the map: one object, two jobs.
- The river is alive but calm: the boat floats, the hammocks swing, the waves pass. Below the water, motion only answers the
  visitor. None of it with reduced motion.
- Names keep their accents, although the census drops them.
- Numbers first, in short sentences. Limits are stated once, near the source.
