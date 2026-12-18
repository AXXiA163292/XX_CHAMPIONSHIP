// Use the same title-field rule when building the catalog and searching it in the browser.
// This includes language-suffixed/prefixed fields, romanizations and aliases without
// requiring a particular locale list. Metadata URLs and image/slug fields are not title text.
export const songTitleFieldPattern = /^(?!.*(?:url|link|image|jacket|slug|count)$)(?:.*(?:title|alias).*)$/i
export const isSongTitleField = (name:string) => songTitleFieldPattern.test(name)

export const songSearchScript = String.raw`window.xxSongSearch = (() => {
    const titleField = ${songTitleFieldPattern};
    const text = value => String(value ?? '').normalize('NFKC').toLowerCase().normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC');
    const fold = value => {const normalized=text(value).trim();return normalized.replace(/[\s\p{P}\p{S}]/gu,'')||normalized;};
    const values = value => Array.isArray(value)?value.flatMap(values):value&&typeof value==='object'?Object.values(value).flatMap(values):value===null||value===undefined?[]:[String(value)];
    const index = (song,extra=[]) => ({
        titles:[...new Set(Object.entries(song).filter(([key])=>titleField.test(key)).flatMap(([,value])=>values(value)).map(fold).filter(Boolean))],
        other:[...new Set([song.id,song.displayCreatorArtist,song.unit,...extra].flatMap(values).map(fold).filter(Boolean))],
    });
    const score = (fields,query) => {
        const q=fold(query);if(!q)return 0;
        if(fields.titles.includes(q))return 0;
        if(fields.titles.some(title=>title.startsWith(q)))return 1;
        if(fields.titles.some(title=>title.includes(q)))return 2;
        if(fields.other.some(value=>value.includes(q)))return 3;
        const terms=text(query).trim().split(/\s+/).map(fold).filter(Boolean);
        if(terms.length>1&&terms.every(term=>[...fields.titles,...fields.other].some(value=>value.includes(term))))return 4;
        return Infinity;
    };
    return {index,score,fold};
})();`
