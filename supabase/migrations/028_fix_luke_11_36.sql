-- 028: Luke 11:36 came from the POC scrape with a missing space ("ഇരുളടഞ്ഞഒരു"); the Day 14 (12 Dec) put-in-order game shows it.
update public.bible_verses
set text = replace(text, 'ഇരുളടഞ്ഞഒരു', 'ഇരുളടഞ്ഞ ഒരു')
where book_id = 49 and chapter = 11 and verse = 36;
