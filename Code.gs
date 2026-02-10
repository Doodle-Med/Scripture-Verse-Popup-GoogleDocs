/**
 * Scripture Verse Popup — Google Docs Add-on
 *
 * Detects Bible references in selected text and displays verses in a sidebar
 * with multi-translation support (HelloAO free API, ESV, api.bible, Interlinear).
 */

/* ──────────────────────────────────────────────
   1.  LIFECYCLE  —  menu & sidebar triggers
   ────────────────────────────────────────────── */

function onOpen(e) {
  DocumentApp.getUi()
    .createAddonMenu()
    .addItem('Open Sidebar', 'showSidebar')
    .addItem('Look Up Selected Text', 'lookupSelection')
    .addSeparator()
    .addItem('Settings', 'showSettings')
    .addToUi();
}

function onInstall(e) {
  onOpen(e);
}

function showSidebar() {
  var html = HtmlService.createHtmlOutputFromFile('Sidebar')
    .setTitle('Scripture Verse Popup')
    .setWidth(360);
  DocumentApp.getUi().showSidebar(html);
}

function showSettings() {
  var html = HtmlService.createHtmlOutputFromFile('Settings')
    .setWidth(500)
    .setHeight(520);
  DocumentApp.getUi().showModalDialog(html, 'Scripture Verse Popup — Settings');
}

function lookupSelection() {
  showSidebar();
}

/* ──────────────────────────────────────────────
   2.  DOCUMENT INTERACTION
   ────────────────────────────────────────────── */

function getSelectedText() {
  var doc = DocumentApp.getActiveDocument();
  var selection = doc.getSelection();
  if (!selection) return '';
  var elements = selection.getRangeElements();
  var text = '';
  for (var i = 0; i < elements.length; i++) {
    var el = elements[i];
    if (el.getElement().editAsText) {
      var t = el.getElement().editAsText();
      if (el.isPartial()) {
        text += t.getText().substring(el.getStartOffset(), el.getEndOffsetInclusive() + 1);
      } else {
        text += t.getText();
      }
      if (i < elements.length - 1) text += ' ';
    }
  }
  return text.trim();
}

/* ──────────────────────────────────────────────
   3.  USER SETTINGS  (PropertiesService)
   ────────────────────────────────────────────── */

function getSettings() {
  var props = PropertiesService.getUserProperties();
  var raw = props.getProperty('svp_settings');
  var defaults = {
    esvApiKey: '',
    bibleApiKey: '',
    defaultTranslation: 'bsb',
    popupFontSize: '14',
    popupTheme: 'auto',
    popupMaxWidth: '500',
    translationCategory: 'main',
    customTranslations: '{}'
  };
  if (!raw) return defaults;
  try {
    var saved = JSON.parse(raw);
    for (var k in defaults) {
      if (saved[k] === undefined) saved[k] = defaults[k];
    }
    return saved;
  } catch (e) {
    return defaults;
  }
}

function saveSettings(settings) {
  PropertiesService.getUserProperties().setProperty('svp_settings', JSON.stringify(settings));
  return 'Saved';
}

/* ──────────────────────────────────────────────
   4.  BUILT-IN TRANSLATIONS REGISTRY
   ────────────────────────────────────────────── */

var BIBLES = {
  esv:          { displayName: 'ESV (English Standard Version)',    apiType: 'esv_org',            categories: ['main','english'] },
  kjv:          { displayName: 'KJV (King James Version)',          apiType: 'helloao', helloaoId: 'eng-kjv',  categories: ['main','english'] },
  bsb:          { displayName: 'BSB (Berean Standard Bible)',       apiType: 'helloao', helloaoId: 'BSB',      categories: ['main','english'], hasAudio: true },
  web:          { displayName: 'WEB (World English Bible)',         apiType: 'helloao', helloaoId: 'ENGWEBP',  categories: ['main','english'] },
  asv:          { displayName: 'ASV (American Standard Version)',   apiType: 'helloao', helloaoId: 'eng-asv',  categories: ['main','english'] },
  interlinear:  { displayName: 'Interlinear (Strong\'s Concordance)', apiType: 'interlinear_strongs', categories: ['main','ancient'] },
  'greek-sbl':  { displayName: 'Greek NT — SBL',                   apiType: 'helloao', helloaoId: 'grcsbl',   categories: ['main','ancient'] },
  'greek-byz':  { displayName: 'Greek NT — Byzantine/Majority',    apiType: 'helloao', helloaoId: 'grcmt',    categories: ['ancient'] },
  'hebrew-ot':  { displayName: 'Hebrew Masoretic OT',              apiType: 'helloao', helloaoId: 'HBOMAS',   categories: ['main','ancient'] }
};

function getTranslations(category) {
  var settings = getSettings();
  var custom = {};
  try { custom = JSON.parse(settings.customTranslations || '{}'); } catch(e) {}
  var all = {};
  for (var k in BIBLES) all[k] = BIBLES[k];
  for (var k in custom)  all[k] = custom[k];
  if (!category || category === 'all') return all;
  var filtered = {};
  for (var k in all) {
    if (all[k].categories && all[k].categories.indexOf(category) >= 0) {
      filtered[k] = all[k];
    }
  }
  return filtered;
}

/* ──────────────────────────────────────────────
   5.  REFERENCE PARSING  (ported from content.js)
   ────────────────────────────────────────────── */

var BOOK_MAP = {
  'gen':'Genesis','ge':'Genesis','gn':'Genesis','genesis':'Genesis',
  'exod':'Exodus','exo':'Exodus','ex':'Exodus','exodus':'Exodus',
  'lev':'Leviticus','le':'Leviticus','lv':'Leviticus','leviticus':'Leviticus',
  'num':'Numbers','nu':'Numbers','nm':'Numbers','nb':'Numbers','numbers':'Numbers',
  'deut':'Deuteronomy','de':'Deuteronomy','dt':'Deuteronomy','deuteronomy':'Deuteronomy',
  'josh':'Joshua','jos':'Joshua','jsh':'Joshua','joshua':'Joshua',
  'judg':'Judges','jdg':'Judges','jg':'Judges','judges':'Judges',
  'ruth':'Ruth','rth':'Ruth','ru':'Ruth',
  '1sam':'1 Samuel','1sa':'1 Samuel','1samuel':'1 Samuel','1 samuel':'1 Samuel',
  '2sam':'2 Samuel','2sa':'2 Samuel','2samuel':'2 Samuel','2 samuel':'2 Samuel',
  '1kgs':'1 Kings','1ki':'1 Kings','1kings':'1 Kings','1 kings':'1 Kings',
  '2kgs':'2 Kings','2ki':'2 Kings','2kings':'2 Kings','2 kings':'2 Kings',
  '1chr':'1 Chronicles','1ch':'1 Chronicles','1chronicles':'1 Chronicles','1 chronicles':'1 Chronicles',
  '2chr':'2 Chronicles','2ch':'2 Chronicles','2chronicles':'2 Chronicles','2 chronicles':'2 Chronicles',
  'ezra':'Ezra','ezr':'Ezra',
  'neh':'Nehemiah','ne':'Nehemiah','nehemiah':'Nehemiah',
  'esth':'Esther','est':'Esther','es':'Esther','esther':'Esther',
  'job':'Job','jb':'Job',
  'ps':'Psalms','psa':'Psalms','psalm':'Psalms','psalms':'Psalms',
  'prov':'Proverbs','pro':'Proverbs','pr':'Proverbs','proverbs':'Proverbs',
  'eccl':'Ecclesiastes','ecc':'Ecclesiastes','ec':'Ecclesiastes','ecclesiastes':'Ecclesiastes',
  'song':'Song of Solomon','sos':'Song of Solomon','sg':'Song of Solomon','songofsolomon':'Song of Solomon','song of solomon':'Song of Solomon','song of songs':'Song of Solomon',
  'isa':'Isaiah','is':'Isaiah','isaiah':'Isaiah',
  'jer':'Jeremiah','je':'Jeremiah','jr':'Jeremiah','jeremiah':'Jeremiah',
  'lam':'Lamentations','la':'Lamentations','lamentations':'Lamentations',
  'ezek':'Ezekiel','eze':'Ezekiel','ezk':'Ezekiel','ezekiel':'Ezekiel',
  'dan':'Daniel','da':'Daniel','dn':'Daniel','daniel':'Daniel',
  'hos':'Hosea','ho':'Hosea','hosea':'Hosea',
  'joel':'Joel','joe':'Joel','jl':'Joel',
  'amos':'Amos','am':'Amos',
  'obad':'Obadiah','ob':'Obadiah','obadiah':'Obadiah',
  'jonah':'Jonah','jon':'Jonah','jnh':'Jonah',
  'mic':'Micah','micah':'Micah',
  'nah':'Nahum','na':'Nahum','nahum':'Nahum',
  'hab':'Habakkuk','habakkuk':'Habakkuk',
  'zeph':'Zephaniah','zep':'Zephaniah','zephaniah':'Zephaniah',
  'hag':'Haggai','haggai':'Haggai',
  'zech':'Zechariah','zec':'Zechariah','zechariah':'Zechariah',
  'mal':'Malachi','malachi':'Malachi',
  'matt':'Matthew','mt':'Matthew','mat':'Matthew','matthew':'Matthew',
  'mark':'Mark','mk':'Mark','mrk':'Mark',
  'luke':'Luke','lk':'Luke','luk':'Luke',
  'john':'John','jn':'John','jhn':'John',
  'acts':'Acts','ac':'Acts','act':'Acts',
  'rom':'Romans','ro':'Romans','rm':'Romans','romans':'Romans',
  '1cor':'1 Corinthians','1co':'1 Corinthians','1corinthians':'1 Corinthians','1 corinthians':'1 Corinthians',
  '2cor':'2 Corinthians','2co':'2 Corinthians','2corinthians':'2 Corinthians','2 corinthians':'2 Corinthians',
  'corinthians':'2 Corinthians',
  'gal':'Galatians','ga':'Galatians','galatians':'Galatians',
  'eph':'Ephesians','ephesians':'Ephesians',
  'phil':'Philippians','php':'Philippians','pp':'Philippians','philippians':'Philippians',
  'col':'Colossians','colossians':'Colossians',
  '1thess':'1 Thessalonians','1th':'1 Thessalonians','1thessalonians':'1 Thessalonians','1 thessalonians':'1 Thessalonians',
  '2thess':'2 Thessalonians','2th':'2 Thessalonians','2thessalonians':'2 Thessalonians','2 thessalonians':'2 Thessalonians',
  '1tim':'1 Timothy','1ti':'1 Timothy','1timothy':'1 Timothy','1 timothy':'1 Timothy',
  '2tim':'2 Timothy','2ti':'2 Timothy','2timothy':'2 Timothy','2 timothy':'2 Timothy',
  'titus':'Titus','tit':'Titus',
  'phlm':'Philemon','phm':'Philemon','philemon':'Philemon',
  'heb':'Hebrews','hebrews':'Hebrews',
  'jas':'James','jm':'James','james':'James',
  '1pet':'1 Peter','1pe':'1 Peter','1pt':'1 Peter','1peter':'1 Peter','1 peter':'1 Peter',
  '2pet':'2 Peter','2pe':'2 Peter','2pt':'2 Peter','2peter':'2 Peter','2 peter':'2 Peter',
  '1john':'1 John','1jn':'1 John','1jhn':'1 John','1 john':'1 John',
  '2john':'2 John','2jn':'2 John','2 john':'2 John',
  '3john':'3 John','3jn':'3 John','3 john':'3 John',
  'jude':'Jude','jud':'Jude',
  'rev':'Revelation','re':'Revelation','revelation':'Revelation','revelations':'Revelation'
};

var SINGLE_CHAPTER_BOOKS = ['Obadiah','Philemon','2 John','3 John','Jude'];

var OSIS_MAP = {
  'Genesis':'GEN','Exodus':'EXO','Leviticus':'LEV','Numbers':'NUM','Deuteronomy':'DEU',
  'Joshua':'JOS','Judges':'JDG','Ruth':'RUT','1 Samuel':'1SA','2 Samuel':'2SA',
  '1 Kings':'1KI','2 Kings':'2KI','1 Chronicles':'1CH','2 Chronicles':'2CH',
  'Ezra':'EZR','Nehemiah':'NEH','Esther':'EST','Job':'JOB','Psalms':'PSA',
  'Proverbs':'PRO','Ecclesiastes':'ECC','Song of Solomon':'SNG','Isaiah':'ISA',
  'Jeremiah':'JER','Lamentations':'LAM','Ezekiel':'EZK','Daniel':'DAN',
  'Hosea':'HOS','Joel':'JOL','Amos':'AMO','Obadiah':'OBA','Jonah':'JON',
  'Micah':'MIC','Nahum':'NAM','Habakkuk':'HAB','Zephaniah':'ZEP','Haggai':'HAG',
  'Zechariah':'ZEC','Malachi':'MAL','Matthew':'MAT','Mark':'MRK','Luke':'LUK',
  'John':'JHN','Acts':'ACT','Romans':'ROM','1 Corinthians':'1CO','2 Corinthians':'2CO',
  'Galatians':'GAL','Ephesians':'EPH','Philippians':'PHP','Colossians':'COL',
  '1 Thessalonians':'1TH','2 Thessalonians':'2TH','1 Timothy':'1TI','2 Timothy':'2TI',
  'Titus':'TIT','Philemon':'PHM','Hebrews':'HEB','James':'JAS','1 Peter':'1PE',
  '2 Peter':'2PE','1 John':'1JN','2 John':'2JN','3 John':'3JN','Jude':'JUD','Revelation':'REV'
};

var INTERLINEAR_BOOK_MAP = {
  'Genesis':'genesis','Exodus':'exodus','Leviticus':'leviticus','Numbers':'numbers',
  'Deuteronomy':'deuteronomy','Joshua':'joshua','Judges':'judges','Ruth':'ruth',
  '1 Samuel':'i_samuel','2 Samuel':'ii_samuel','1 Kings':'i_kings','2 Kings':'ii_kings',
  '1 Chronicles':'i_chronicles','2 Chronicles':'ii_chronicles','Ezra':'ezra','Nehemiah':'nehemiah',
  'Esther':'esther','Job':'job','Psalms':'psalms','Proverbs':'proverbs',
  'Ecclesiastes':'ecclesiastes','Song of Solomon':'song_of_solomon','Isaiah':'isaiah',
  'Jeremiah':'jeremiah','Lamentations':'lamentations','Ezekiel':'ezekiel','Daniel':'daniel',
  'Hosea':'hosea','Joel':'joel','Amos':'amos','Obadiah':'obadiah','Jonah':'jonah',
  'Micah':'micah','Nahum':'nahum','Habakkuk':'habakkuk','Zephaniah':'zephaniah',
  'Haggai':'haggai','Zechariah':'zechariah','Malachi':'malachi','Matthew':'matthew',
  'Mark':'mark','Luke':'luke','John':'john','Acts':'acts','Romans':'romans',
  '1 Corinthians':'i_corinthians','2 Corinthians':'ii_corinthians','Galatians':'galatians',
  'Ephesians':'ephesians','Philippians':'philippians','Colossians':'colossians',
  '1 Thessalonians':'i_thessalonians','2 Thessalonians':'ii_thessalonians',
  '1 Timothy':'i_timothy','2 Timothy':'ii_timothy','Titus':'titus','Philemon':'philemon',
  'Hebrews':'hebrews','James':'james','1 Peter':'i_peter','2 Peter':'ii_peter',
  '1 John':'i_john','2 John':'ii_john','3 John':'iii_john','Jude':'jude','Revelation':'revelation'
};

var OT_BOOKS = ['Genesis','Exodus','Leviticus','Numbers','Deuteronomy','Joshua','Judges','Ruth',
  '1 Samuel','2 Samuel','1 Kings','2 Kings','1 Chronicles','2 Chronicles','Ezra','Nehemiah',
  'Esther','Job','Psalms','Proverbs','Ecclesiastes','Song of Solomon','Isaiah','Jeremiah',
  'Lamentations','Ezekiel','Daniel','Hosea','Joel','Amos','Obadiah','Jonah','Micah','Nahum',
  'Habakkuk','Zephaniah','Haggai','Zechariah','Malachi'];

function parseReference(text) {
  if (!text || text.length < 3 || text.length > 120) return null;
  // Normalize dashes
  var normalized = text.replace(/[\u2010\u2011\u2012\u2013\u2014\u2015\u2212\uFE58\uFE63\uFF0D]/g, '-')
                       .replace(/\s+/g, ' ').trim();
  // Strip outer quotes/parens/brackets
  normalized = normalized.replace(/^[\(\[\"\'\u201C\u201D\u2018\u2019]+/, '')
                         .replace(/[\)\]\"\'\u201C\u201D\u2018\u2019\.\,\;\:]+$/, '').trim();
  // Pattern: Book Chapter:Verse(-EndVerse or -EndChapter:EndVerse)
  var m = normalized.match(/^((?:\d\s*)?[A-Za-z]+(?:\s+[A-Za-z]+)*)\s*(\d+)(?:\s*[:\.]\s*(\d+)(?:\s*-\s*(\d+)(?:\s*[:\.]\s*(\d+))?)?)?/i);
  if (!m) return null;
  var rawBook = m[1].replace(/\.\s*/g, '').trim();
  var firstNum = parseInt(m[2], 10);
  var secondNum = m[3] ? parseInt(m[3], 10) : null;
  var thirdNum = m[4] ? parseInt(m[4], 10) : null;
  var fourthNum = m[5] ? parseInt(m[5], 10) : null;
  // Resolve book name
  var bookKey = rawBook.toLowerCase().replace(/\s+/g, ' ');
  var book = BOOK_MAP[bookKey];
  if (!book) {
    // Try prefix match
    for (var k in BOOK_MAP) {
      if (k.indexOf(bookKey) === 0) { book = BOOK_MAP[k]; break; }
    }
  }
  if (!book) return null;
  var isSingleChap = SINGLE_CHAPTER_BOOKS.indexOf(book) >= 0;
  var chapter, startVerse, endVerse, endChapter;
  if (isSingleChap) {
    chapter = 1;
    if (secondNum !== null) {
      startVerse = firstNum;
      endVerse = secondNum;
    } else if (thirdNum !== null) {
      startVerse = firstNum;
      endVerse = thirdNum;
    } else {
      startVerse = firstNum;
      endVerse = null;
    }
    endChapter = 1;
  } else {
    chapter = firstNum;
    startVerse = secondNum !== null ? secondNum : 1;
    if (fourthNum !== null) {
      endChapter = thirdNum;
      endVerse = fourthNum;
    } else if (thirdNum !== null) {
      if (secondNum !== null) {
        endChapter = chapter;
        endVerse = thirdNum;
        if (endVerse < startVerse) { endChapter = thirdNum; endVerse = null; }
      } else {
        endChapter = thirdNum;
        endVerse = null;
      }
    } else {
      endChapter = chapter;
      endVerse = secondNum !== null ? secondNum : null;
    }
  }
  return { book: book, chapter: chapter, startVerse: startVerse, endVerse: endVerse, endChapter: endChapter || chapter };
}


/* ──────────────────────────────────────────────
   6.  VERSE FETCHING  (server-side via UrlFetchApp)
   ────────────────────────────────────────────── */

function fetchVerse(translationKey, referenceText) {
  var ref = parseReference(referenceText);
  if (!ref) return { error: 'Could not parse scripture reference: "' + referenceText + '"' };

  var settings = getSettings();
  var translations = getTranslations('all');
  var info = translations[translationKey];
  if (!info) return { error: 'Translation "' + translationKey + '" not found.' };

  var osisBook = OSIS_MAP[ref.book] || null;
  var result = { reference: ref.book + ' ' + ref.chapter + ':' + ref.startVerse, html: '', audioLinks: null };
  if (ref.endVerse && ref.endChapter === ref.chapter) {
    result.reference = ref.book + ' ' + ref.chapter + ':' + ref.startVerse + '-' + ref.endVerse;
  } else if (ref.endChapter !== ref.chapter) {
    result.reference = ref.book + ' ' + ref.chapter + ':' + ref.startVerse + '-' + ref.endChapter + ':' + (ref.endVerse || '1');
  }

  try {
    switch (info.apiType) {

      case 'esv_org': {
        var apiKey = settings.esvApiKey;
        if (!apiKey) return { error: 'ESV API key not configured. Go to Settings to add one.' };
        var passage = ref.book + ' ' + ref.chapter + ':' + ref.startVerse;
        if (ref.endVerse && ref.endChapter === ref.chapter) passage += '-' + ref.endVerse;
        else if (ref.endChapter !== ref.chapter) passage += '-' + ref.endChapter + ':' + (ref.endVerse || '999');
        var url = 'https://api.esv.org/v3/passage/text/?q=' + encodeURIComponent(passage)
          + '&include-headings=false&include-footnotes=false&include-verse-numbers=true&include-short-copyright=true&include-passage-references=false';
        var resp = UrlFetchApp.fetch(url, { headers: { 'Authorization': 'Token ' + apiKey }, muteHttpExceptions: true });
        if (resp.getResponseCode() !== 200) return { error: 'ESV API error: HTTP ' + resp.getResponseCode() };
        var data = JSON.parse(resp.getContentText());
        result.html = '<span class="svp-passage-text">' + (data.passages ? data.passages.join('<hr>') : 'No passage found.') + '</span>';
        break;
      }

      case 'helloao': {
        if (!osisBook) return { error: 'OSIS book code not found for: ' + ref.book };
        var helloaoId = info.helloaoId;
        var isOT = OT_BOOKS.indexOf(ref.book) >= 0;
        if (helloaoId === 'HBOMAS' && !isOT) return { error: 'Hebrew Masoretic OT does not contain New Testament books. Try a Greek or English translation for ' + ref.book + '.' };
        if ((helloaoId === 'grcsbl' || helloaoId === 'grcmt') && isOT) return { error: 'Greek NT does not contain Old Testament books. Try the Hebrew Masoretic OT or an English translation for ' + ref.book + '.' };
        var finalEndChap = ref.endChapter || ref.chapter;
        var htmlParts = [];
        for (var ch = ref.chapter; ch <= finalEndChap; ch++) {
          var haoUrl = 'https://bible.helloao.org/api/' + helloaoId + '/' + osisBook + '/' + ch + '.json';
          var haoResp = UrlFetchApp.fetch(haoUrl, { muteHttpExceptions: true });
          if (haoResp.getResponseCode() !== 200) return { error: 'HelloAO API error for chapter ' + ch + ': HTTP ' + haoResp.getResponseCode() };
          var haoText = haoResp.getContentText();
          var haoData;
          try { haoData = JSON.parse(haoText); }
          catch (e) {
            var lastBrace = haoText.lastIndexOf('}');
            if (lastBrace > 0) { try { haoData = JSON.parse(haoText.substring(0, lastBrace + 1)); } catch(e2) { return { error: 'Failed to parse response for chapter ' + ch }; } }
            else return { error: 'Failed to parse response for chapter ' + ch };
          }
          var chContent = haoData.chapter ? haoData.chapter.content : null;
          if (!chContent) return { error: 'Chapter data not found for ch. ' + ch };
          var vStart = (ch === ref.chapter) ? ref.startVerse : 1;
          var vEnd = (ch === finalEndChap && ref.endVerse !== null) ? ref.endVerse : 999;
          var chHtml = '';
          for (var i = 0; i < chContent.length; i++) {
            var item = chContent[i];
            if (item.type !== 'verse') continue;
            if (item.number < vStart || item.number > vEnd) continue;
            chHtml += '<sup>' + item.number + '</sup>' + extractHelloAoText_(item.content).trim() + ' ';
          }
          if (ch !== ref.chapter && chHtml) chHtml = '<h4 style="font-size:0.9em;margin:8px 0 4px;">Chapter ' + ch + '</h4>' + chHtml;
          htmlParts.push(chHtml);
          if (ch === ref.chapter && haoData.thisChapterAudioLinks && Object.keys(haoData.thisChapterAudioLinks).length > 0) {
            result.audioLinks = haoData.thisChapterAudioLinks;
          }
        }
        result.html = '<span class="svp-passage-text">' + htmlParts.join('').trim() + '</span>';
        break;
      }

      case 'interlinear_strongs': {
        var ilBook = INTERLINEAR_BOOK_MAP[ref.book];
        if (!ilBook) return { error: 'Interlinear data not available for: ' + ref.book };
        var finalIlEnd = ref.endChapter || ref.chapter;
        var ilParts = [];
        for (var ch = ref.chapter; ch <= finalIlEnd; ch++) {
          var ilUrl = 'https://raw.githubusercontent.com/tahmmee/interlinear_bibledata/master/src/' + ilBook + '/' + ch + '.json';
          var ilResp = UrlFetchApp.fetch(ilUrl, { muteHttpExceptions: true });
          if (ilResp.getResponseCode() !== 200) return { error: 'Interlinear data not found for ' + ref.book + ' chapter ' + ch };
          var ilData = JSON.parse(ilResp.getContentText());
          var vStart = (ch === ref.chapter) ? ref.startVerse : 1;
          var keys = Object.keys(ilData).map(Number).filter(function(n) { return !isNaN(n); });
          var vEnd = (ch === finalIlEnd && ref.endVerse !== null) ? ref.endVerse : Math.max.apply(null, keys);
          var chHtml = '';
          for (var v = vStart; v <= vEnd; v++) {
            var words = ilData[String(v)];
            if (!words) continue;
            chHtml += '<div class="il-verse"><sup>' + v + '</sup> ';
            for (var w = 0; w < words.length; w++) {
              var word = words[w];
              var num = word.number || '';
              var numDigits = num.replace(/[^0-9]/g, '');
              var lang = num.charAt(0) === 'h' ? 'hebrew' : 'greek';
              var href = numDigits ? 'https://biblehub.com/' + lang + '/' + numDigits + '.htm' : '';
              var numHtml = href
                ? '<a href="' + href + '" target="_blank" class="il-num">' + num + '</a>'
                : '<span class="il-num">' + num + '</span>';
              chHtml += '<span class="il-word" title="' + num + '"><span class="il-eng">' + word.text + '</span><br>' + numHtml + '</span> ';
            }
            chHtml += '</div>';
          }
          ilParts.push(chHtml);
        }
        result.html = '<span class="svp-passage-text svp-interlinear">' + ilParts.join('').trim() + '</span>';
        break;
      }

      case 'scripture_api_bible': {
        var apiKey = settings.bibleApiKey || info.apiKey;
        if (!apiKey) return { error: 'api.bible API key not configured. Go to Settings to add one.' };
        if (!osisBook) return { error: 'OSIS book code not found for: ' + ref.book };
        var passageId = osisBook + '.' + ref.chapter;
        if (ref.startVerse > 1 || ref.endVerse) {
          passageId += '.' + ref.startVerse;
          if (ref.endChapter !== ref.chapter) passageId += '-' + osisBook + '.' + ref.endChapter + (ref.endVerse ? '.' + ref.endVerse : '.1');
          else if (ref.endVerse && ref.endVerse !== ref.startVerse) passageId += '-' + osisBook + '.' + ref.chapter + '.' + ref.endVerse;
        }
        var sabUrl = 'https://api.scripture.api.bible/v1/bibles/' + info.bibleId + '/passages/' + encodeURIComponent(passageId)
          + '?content-type=html&include-notes=false&include-titles=true&include-chapter-numbers=false&include-verse-numbers=true&include-verse-spans=true';
        var sabResp = UrlFetchApp.fetch(sabUrl, { headers: { 'api-key': apiKey }, muteHttpExceptions: true });
        if (sabResp.getResponseCode() !== 200) return { error: 'api.bible error: HTTP ' + sabResp.getResponseCode() };
        var sabData = JSON.parse(sabResp.getContentText());
        result.html = (sabData.data && sabData.data.content)
          ? '<span class="svp-passage-text">' + sabData.data.content.trim() + '</span>'
          : '<em>Passage not found (api.bible).</em>';
        break;
      }

      default:
        return { error: 'Unknown translation type: ' + info.apiType };
    }
  } catch (e) {
    return { error: 'Fetch error: ' + e.message };
  }

  return result;
}


/* ──────────────────────────────────────────────
   7.  HELPERS
   ────────────────────────────────────────────── */

function extractHelloAoText_(contentArr) {
  if (!contentArr) return '';
  var out = '';
  for (var i = 0; i < contentArr.length; i++) {
    var c = contentArr[i];
    if (typeof c === 'string') { out += c; continue; }
    if (c && typeof c === 'object') {
      if (typeof c.text === 'string') { out += c.text; continue; }
      if (c.content && c.content.length) { out += extractHelloAoText_(c.content); continue; }
    }
  }
  return out;
}
