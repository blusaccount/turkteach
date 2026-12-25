# Pictures in the lessons

What the pictures do, and the evidence each decision rests on. Data: `src/content/visuals.ts`. Drawings: `src/ui/scenes/`. Styles and motion: `src/visuals.css`.

## Rules, and why

| Rule | Evidence | How strong |
| --- | --- | --- |
| Show the idea behind the form, not an illustration of the word. The cat crosses the threshold for *-e*, sits inside for *-de*. | For German two-way prepositions, only the version that combined the "crossing a border" idea **with** animation clearly improved results; the same idea as a still picture, or the usual "wo/wohin" rule, did not ([Scheller 2008, review](https://elibrary.narr.digital/xibrary/flul201010198)). | One larger study and two small ones, on German. The closest match to Turkish cases there is. |
| Move something only where the grammar means movement or change. | Animation beats still pictures only slightly: g = 0.23 over 61 studies ([Berney & Bétrancourt 2016](https://www.sciencedirect.com/science/article/abs/pii/S0360131516301336)). It is 0.40 when the animation shows the content itself ([Höffler & Leutner 2007](https://www.sciencedirect.com/science/article/pii/S0959475207001077)). | Meta-analyses, mostly science topics. |
| The learner decides first, then the picture answers. | Predicting what a machine does improved understanding, with or without an animation ([Hegarty, Kriz & Cate 2003](https://eric.ed.gov/?id=EJ761566)). | Experiments, not on language. |
| After a mistake, show the picture, not just "wrong". | Diagram feedback on English prepositions beat right/wrong feedback, most of all for weaker learners ([Zhao et al. 2020](https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/abs/schematic-diagrams-in-second-language-learning-of-english-prepositions/3A9FAD7F733CED6C5C683082931DF243)). It did not beat a written rule ([Wong et al. 2018](https://onlinelibrary.wiley.com/doi/10.1111/lang.12278)), so the app keeps the one-line rule next to the picture. | Direct, on language. |
| One colour per kind of ending, everywhere. No blinking. | Signals such as colour coding help remembering (g = 0.53) and transfer (g = 0.33); blinking hurts transfer ([Schneider et al., summary](https://www.clearinghouse.edu.tum.de/wp-content/uploads/2018/12/CHU_KR-22_-Schneider_2017_Lernmaterial_Hervorhebungen.pdf)). Highlighting forms in a text helps language learners too, g = 0.54 ([Rassaei & Jabbarpoor 2025](https://www.degruyterbrill.com/document/doi/10.1515/iral-2025-0118/pdf?lang=de)). | Meta-analyses. |
| No decoration next to a picture that explains. That is why the plate disappears on these cards. | Interesting but irrelevant extras lower learning; 58 studies, over 7,500 learners, and worse next to a diagram ([Sundararajan & Adesope 2020](https://www.eurekalert.org/news-releases/504893)). | Meta-analysis. |
| Few memory tricks, always with a picture, always practised right after (Fıstıkçı Şahap and the hard shells). | Keyword tricks fade fast on their own; supplied pictures improved long-term memory ([Thomas & Wang](https://imagesrvr.epnet.com/embimages/pdh2/xap/xap24330.pdf)), and so did combining them with recall ([Miyatsu & McDaniel 2019](https://link.springer.com/article/10.3758/s13421-019-00936-2)). | Experiments, on vocabulary. |

**What this does not prove.** No study was found that tests these particular pictures, or pictures for Turkish endings at all. The metaphors themselves (tea glass, rope, shoes at the door) are our own design, following the rules above.

## The picture language

The same few things come back in every lesson, so a new ending only adds one new idea.

| Picture | Steps | Idea |
| --- | --- | --- |
| Cat and house | wo, wohin, woher | *-e* crosses the threshold inwards, *-de* rests inside, *-den* crosses it outwards |
| Tea glass on a line of time | jetzt, gestern, morgen, immer | *-iyor* is being drunk, *-di* is empty, *-ecek* is still full, *-ir* is one glass every day |
| Five people | ich bin, mein, gestern, lass uns | *ben* and *biz* on this side, *sen* and *siz* opposite, *o* further away |
| Pointing finger | den, die, das | *-ı* points at one particular glass; without it, any glass will do |
| Rope with two ends | Ayşes Haus | the owner and the thing both have to hold on |
| Barrier | wollen, können | open, closed, or only dreamt of |
| Shoes at the door | offenbar | *-di*: you saw her come in. *-miş*: you only see her shoes, or were told |
| Train | nicht, fragen | the person moves to the last wagon |
| Day and night | alle Endungen with a/e | light vowels take *e*, dark ones *a*; dots on the letter mean light |
| Mouths | alle Endungen with ı/i/u/ü | light or dark, round or wide |
| Pistachio shells, melting letter, bridge | sound changes | hard meets hard; p, ç, t, k soften between vowels; y joins two vowels |

## Where they appear

- **Lessons**: card type `see`. Tapping a wrong ending is allowed and plays what that ending means.
- **Exercises**: kind `see` shows a picture and asks for the Turkish form, without German in between.
- **After a mistake** (`src/ui/scenes/why.ts`): a sound slip shows the rule at the letter that broke, a wrong case shows what was said next to what was meant.

With "reduce motion" switched on, every picture jumps to its last frame, which is drawn to be readable on its own.

Language: labels that only orient (gestern, jetzt, morgen) are German. Turkish appears in a picture only where it is what the step teaches, such as ben, sen, biz.
