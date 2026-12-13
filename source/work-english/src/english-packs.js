
/* =========================================================
   ENGLISH CHALLENGE: QUESTION PACKS (Phase 11)
   One data file, grouped by level and topic. All questions are original and simple.
   level: 'es' = elementary school, 'jhs' = junior high school.
   A pack has ONE of these lists:
     words: [word, picture]            picture = an emoji, a number, or a colour like '#e53935'
     fill:  [sentence with ___, right answer, wrong 1, wrong 2, (wrong 3)]
     reply: [question, best answer, wrong 1, wrong 2, (wrong 3)]
   ask: the question shown with a picture (words packs only).
   To add a pack: add an object here, or call PinoKart.addQuestionPack(pack) from the dashboard.
   The data is built the first time English Challenge opens (in the real build this file is its own chunk).
   ========================================================= */
const EN_PACK_DATA = () => [
  // ---------- elementary ----------
  { id: 'colors', name: 'Colors', level: 'es', icon: '🎨', ask: 'What color is this?', words: [
    ['red', '#e53935'], ['blue', '#1e66f5'], ['yellow', '#ffd23f'], ['green', '#22b35e'], ['orange', '#ff8a2b'],
    ['purple', '#8a4dff'], ['pink', '#ff7ab6'], ['black', '#1d2340'], ['white', '#ffffff'], ['brown', '#8d5a35']] },
  { id: 'animals', name: 'Animals', level: 'es', icon: '🐶', ask: 'What animal is this?', words: [
    ['dog', '🐶'], ['cat', '🐱'], ['rabbit', '🐰'], ['bear', '🐻'], ['panda', '🐼'], ['lion', '🦁'], ['tiger', '🐯'], ['monkey', '🐵'],
    ['elephant', '🐘'], ['pig', '🐷'], ['cow', '🐮'], ['horse', '🐴'], ['frog', '🐸'], ['koala', '🐨'], ['penguin', '🐧'], ['fish', '🐟']] },
  { id: 'food', name: 'Food', level: 'es', icon: '🍎', ask: 'What food is this?', words: [
    ['apple', '🍎'], ['banana', '🍌'], ['grapes', '🍇'], ['strawberry', '🍓'], ['peach', '🍑'], ['lemon', '🍋'], ['cherries', '🍒'], ['pineapple', '🍍'],
    ['pizza', '🍕'], ['hamburger', '🍔'], ['rice', '🍚'], ['bread', '🍞'], ['cake', '🍰'], ['ice cream', '🍦'], ['spaghetti', '🍝'], ['salad', '🥗'], ['milk', '🥛'], ['egg', '🥚']] },
  { id: 'sports', name: 'Sports', level: 'es', icon: '⚽', ask: 'What sport is this?', words: [
    ['soccer', '⚽'], ['baseball', '⚾'], ['basketball', '🏀'], ['tennis', '🎾'], ['volleyball', '🏐'], ['table tennis', '🏓'],
    ['badminton', '🏸'], ['swimming', '🏊'], ['skiing', '⛷️'], ['rugby', '🏉']] },
  { id: 'weather', name: 'Weather', level: 'es', icon: '☀️', ask: 'How is the weather?', words: [
    ['sunny', '☀️'], ['rainy', '🌧️'], ['cloudy', '☁️'], ['snowy', '❄️'], ['windy', '🌬️'], ['stormy', '⛈️']] },
  { id: 'feelings', name: 'Feelings', level: 'es', icon: '😄', ask: 'Which feeling is this?', words: [
    ['happy', '😄'], ['sad', '😢'], ['angry', '😠'], ['sleepy', '😴'], ['hot', '🥵'], ['cold', '🥶'], ['surprised', '😲'], ['scared', '😨']] },
  { id: 'town', name: 'Places in town', level: 'es', icon: '🏫', ask: 'What place is this?', words: [
    ['school', '🏫'], ['hospital', '🏥'], ['post office', '🏤'], ['station', '🚉'], ['park', '🏞️'], ['library', '📚'], ['bank', '🏦'],
    ['supermarket', '🛒'], ['museum', '🏛️'], ['restaurant', '🍽️'], ['bakery', '🥐'], ['hotel', '🏨'], ['castle', '🏯'], ['shrine', '⛩️']] },
  { id: 'subjects', name: 'School subjects', level: 'es', icon: '🔬', ask: 'Which subject is this?', words: [
    ['English', '🔤'], ['math', '➗'], ['science', '🔬'], ['music', '🎵'], ['P.E.', '🏃'], ['art', '🎨'], ['social studies', '🌏'], ['calligraphy', '🖌️'], ['home economics', '🧵']] },
  { id: 'numbers', name: 'Numbers', level: 'es', icon: '🔢', ask: 'What number is this?', words: [
    ['three', '3'], ['five', '5'], ['eight', '8'], ['eleven', '11'], ['twelve', '12'], ['thirteen', '13'], ['fourteen', '14'], ['fifteen', '15'],
    ['sixteen', '16'], ['eighteen', '18'], ['twenty', '20'], ['thirty', '30'], ['forty', '40'], ['fifty', '50'], ['sixty', '60'], ['eighty', '80'], ['one hundred', '100']] },
  { id: 'jobs', name: 'Jobs', level: 'es', icon: '🧑‍🍳', ask: 'What job is this?', words: [
    ['doctor', '🧑‍⚕️'], ['teacher', '🧑‍🏫'], ['cook', '🧑‍🍳'], ['farmer', '🧑‍🌾'], ['pilot', '🧑‍✈️'], ['firefighter', '🧑‍🚒'],
    ['police officer', '👮'], ['singer', '🧑‍🎤'], ['astronaut', '🧑‍🚀'], ['artist', '🧑‍🎨'], ['scientist', '🧑‍🔬']] },
  { id: 'calendar', name: 'Days and months', level: 'es', icon: '📅', fill: [
    ['The day after Monday is ___.', 'Tuesday', 'Thursday', 'Sunday', 'Friday'],
    ['The day after Friday is ___.', 'Saturday', 'Sunday', 'Thursday', 'Monday'],
    ['The day before Sunday is ___.', 'Saturday', 'Monday', 'Friday', 'Wednesday'],
    ['The day after Tuesday is ___.', 'Wednesday', 'Thursday', 'Monday', 'Saturday'],
    ['The day after Wednesday is ___.', 'Thursday', 'Tuesday', 'Friday', 'Sunday'],
    ['The first month of the year is ___.', 'January', 'June', 'March', 'December'],
    ['The last month of the year is ___.', 'December', 'November', 'January', 'October'],
    ['Christmas is in ___.', 'December', 'August', 'April', 'July'],
    ['The month after March is ___.', 'April', 'May', 'February', 'August'],
    ['Children’s Day in Japan is in ___.', 'May', 'March', 'October', 'January'],
    ['The month after July is ___.', 'August', 'June', 'September', 'March'],
    ['The month before October is ___.', 'September', 'November', 'July', 'February']] },
  { id: 'sentences', name: 'Simple sentences', level: 'es', icon: '✏️', fill: [
    ['I ___ soccer every day.', 'play', 'drink', 'read'],
    ['I ___ milk every morning.', 'drink', 'play', 'sing'],
    ['I ___ books in the library.', 'read', 'swim', 'drink'],
    ['I can ___ the piano.', 'play', 'eat', 'read'],
    ['I want to ___ a doctor.', 'be', 'eat', 'swim'],
    ['Let’s ___ to the park.', 'go', 'eat', 'drink'],
    ['I ___ ten years old.', 'am', 'is', 'are'],
    ['This ___ my friend, Ken.', 'is', 'am', 'are'],
    ['___ you like music?', 'Do', 'Are', 'Is'],
    ['I’d ___ pizza, please.', 'like', 'am', 'is'],
    ['Turn ___ at the corner.', 'left', 'under', 'in']] },
  { id: 'qa', name: 'Questions and answers', level: 'es', icon: '💬', reply: [
    ['How are you?', 'I’m fine, thank you.', 'It’s Monday.', 'I like dogs.', 'Yes, I can.'],
    ['What color do you like?', 'I like blue.', 'I’m ten.', 'It’s sunny.', 'I can swim.'],
    ['How old are you?', 'I’m eleven.', 'I’m happy.', 'It’s red.', 'I like soccer.'],
    ['How is the weather today?', 'It’s rainy.', 'It’s a cat.', 'I’m hungry.', 'I want pizza.'],
    ['What do you want?', 'I want an apple, please.', 'I’m fine.', 'It’s Tuesday.', 'Yes, I do.'],
    ['Do you like cats?', 'Yes, I do.', 'Yes, I am.', 'I’m a cat.', 'It’s white.'],
    ['Can you swim?', 'Yes, I can.', 'Yes, I do.', 'It’s blue.', 'I’m twelve.'],
    ['What time is it?', 'It’s seven o’clock.', 'It’s Sunday.', 'It’s sunny.', 'I’m seven.'],
    ['When is your birthday?', 'My birthday is May 5th.', 'I’m ten.', 'It’s a cake.', 'Yes, it is.'],
    ['Where is the library?', 'Go straight. It’s on your right.', 'I like books.', 'It’s Monday.', 'Yes, it is.'],
    ['What subject do you like?', 'I like science.', 'I’m good.', 'It’s sunny.', 'Yes, I can.'],
    ['What would you like?', 'I’d like spaghetti, please.', 'I’m fine.', 'It’s five o’clock.', 'I’m eleven.'],
    ['Where do you want to go?', 'I want to go to Italy.', 'I like soccer.', 'It’s cold.', 'I’m twelve.'],
    ['Who is your hero?', 'My hero is my mother.', 'It’s my bag.', 'It’s Friday.', 'I like ramen.'],
    ['What did you do in summer vacation?', 'I went to the sea.', 'I’m fine.', 'It’s sunny.', 'I’m a student.']] },

  // ---------- junior high ----------
  { id: 'be', name: 'am, is, are', level: 'jhs', icon: '🙋', fill: [
    ['I ___ a student.', 'am', 'is', 'are', 'be'],
    ['She ___ my sister.', 'is', 'am', 'are', 'be'],
    ['They ___ from Canada.', 'are', 'is', 'am', 'be'],
    ['Ken and I ___ classmates.', 'are', 'am', 'is', 'be'],
    ['___ you a soccer fan?', 'Are', 'Is', 'Am', 'Do'],
    ['This bag ___ very heavy.', 'is', 'are', 'am', 'be'],
    ['We ___ hungry now.', 'are', 'is', 'am', 'be'],
    ['My dog ___ white and brown.', 'is', 'are', 'am', 'be'],
    ['___ your brother tall?', 'Is', 'Are', 'Am', 'Does'],
    ['I ___ not sleepy.', 'am', 'is', 'are', 'do']] },
  { id: 'present', name: 'do and does', level: 'jhs', icon: '🎸', fill: [
    ['___ you play the guitar?', 'Do', 'Does', 'Are', 'Is'],
    ['___ your mother cook every day?', 'Does', 'Do', 'Is', 'Are'],
    ['He ___ soccer after school.', 'plays', 'play', 'playing', 'is play'],
    ['My sister ___ English very well.', 'speaks', 'speak', 'speaking', 'is speak'],
    ['I ___ like natto.', 'don’t', 'doesn’t', 'am not', 'isn’t'],
    ['Kenta ___ have a cat.', 'doesn’t', 'don’t', 'isn’t', 'aren’t'],
    ['She ___ to school by bike.', 'goes', 'go', 'going', 'gos'],
    ['We ___ lunch at noon.', 'eat', 'eats', 'eating', 'is eat'],
    ['Does he like music? Yes, he ___.', 'does', 'do', 'is', 'likes'],
    ['Tom ___ TV every night.', 'watches', 'watch', 'watchs', 'watching']] },
  { id: 'past', name: 'Past tense', level: 'jhs', icon: '📸', fill: [
    ['I ___ to Kyoto last week.', 'went', 'go', 'goes', 'going'],
    ['We ___ pizza yesterday.', 'ate', 'eat', 'eated', 'eating'],
    ['They ___ soccer yesterday.', 'played', 'play', 'plays', 'playing'],
    ['Did you ___ your homework?', 'do', 'did', 'does', 'done'],
    ['I ___ my bag at school yesterday.', 'left', 'leave', 'leaved', 'leaves'],
    ['He ___ up at six this morning.', 'got', 'get', 'gets', 'getting'],
    ['We ___ a lot of photos last summer.', 'took', 'take', 'taked', 'takes'],
    ['___ you see the movie last Sunday?', 'Did', 'Do', 'Were', 'Does'],
    ['I ___ busy yesterday.', 'was', 'were', 'am', 'did'],
    ['They ___ at home last night.', 'were', 'was', 'are', 'did'],
    ['I didn’t ___ TV last night.', 'watch', 'watched', 'watches', 'watching']] },
  { id: 'ing', name: 'Doing now (-ing)', level: 'jhs', icon: '🏃', fill: [
    ['He is ___ now.', 'running', 'run', 'runs', 'ran'],
    ['They are ___ lunch.', 'eating', 'eat', 'eats', 'ate'],
    ['I am ___ a letter.', 'writing', 'write', 'writes', 'writeing'],
    ['Look! The baby is ___.', 'sleeping', 'sleep', 'sleeps', 'slept'],
    ['What ___ you doing?', 'are', 'do', 'is', 'does'],
    ['She is ___ in the pool.', 'swimming', 'swiming', 'swim', 'swims'],
    ['We are ___ for the bus.', 'waiting', 'wait', 'waits', 'waited'],
    ['___ he studying now?', 'Is', 'Does', 'Are', 'Do']] },
  { id: 'future', name: 'can, will, going to', level: 'jhs', icon: '🔮', fill: [
    ['She ___ play the piano well.', 'can', 'cans', 'is', 'does'],
    ['___ you ride a unicycle?', 'Can', 'Are', 'Does', 'Is'],
    ['I ___ swim. I’m afraid of water.', 'can’t', 'can', 'am', 'don’t can'],
    ['It ___ rain tomorrow.', 'will', 'is', 'does', 'was'],
    ['I’m going to ___ my grandma this weekend.', 'visit', 'visited', 'visits', 'visiting'],
    ['We ___ going to have a party.', 'are', 'will', 'do', 'is'],
    ['He will ___ busy next week.', 'be', 'is', 'was', 'being']] },
  { id: 'compare', name: 'Comparisons', level: 'jhs', icon: '🗻', fill: [
    ['Mt. Fuji is ___ than Mt. Takao.', 'higher', 'high', 'highest', 'more high'],
    ['This is the ___ book in the library.', 'oldest', 'old', 'older', 'most old'],
    ['My bag is ___ than yours.', 'bigger', 'big', 'biggest', 'more big'],
    ['Soccer is ___ popular than golf in my class.', 'more', 'most', 'very', 'much'],
    ['This is the ___ interesting movie of the year.', 'most', 'more', 'very', 'best'],
    ['Ken runs ___ than Taro.', 'faster', 'fast', 'fastest', 'more fast'],
    ['I like summer ___ than winter.', 'better', 'best', 'good', 'more good'],
    ['Tokyo Skytree is the ___ tower in Japan.', 'tallest', 'taller', 'tall', 'most tall'],
    ['This question is as ___ as that one.', 'easy', 'easier', 'easiest', 'more easy']] },
  { id: 'wh', name: 'Question words', level: 'jhs', icon: '❓', fill: [
    ['___ is your birthday? It’s May 10th.', 'When', 'Where', 'Who', 'What'],
    ['___ do you live? In Osaka.', 'Where', 'When', 'Who', 'How'],
    ['___ is that boy? He’s my brother.', 'Who', 'What', 'Where', 'How'],
    ['___ do you go to school? By bike.', 'How', 'What', 'Who', 'When'],
    ['___ old are you? I’m thirteen.', 'How', 'What', 'Who', 'When'],
    ['___ bag is this? It’s Yuki’s.', 'Whose', 'Who', 'What', 'Where'],
    ['___ do you like, cats or dogs? Dogs.', 'Which', 'Who', 'Where', 'When'],
    ['___ time do you get up? At six.', 'What', 'How', 'Who', 'Where'],
    ['___ is it? It’s 1,500 yen.', 'How much', 'How many', 'Who', 'Where'],
    ['___ pens do you have? Three.', 'How many', 'How much', 'Who', 'Where']] },
  { id: 'there', name: 'there is, at, in, on', level: 'jhs', icon: '🕖', fill: [
    ['There ___ a cat under the table.', 'is', 'are', 'am', 'be'],
    ['There ___ three books on the desk.', 'are', 'is', 'am', 'be'],
    ['___ there a park near your house?', 'Is', 'Are', 'Do', 'Does'],
    ['I get up ___ six thirty.', 'at', 'in', 'on', 'to'],
    ['My birthday is ___ April.', 'in', 'on', 'at', 'to'],
    ['We have P.E. ___ Fridays.', 'on', 'in', 'at', 'to'],
    ['I go to bed ___ ten.', 'at', 'on', 'in', 'for']] },
  { id: 'actions', name: 'Action words', level: 'jhs', icon: '🎤', ask: 'What are they doing?', words: [
    ['running', '🏃'], ['swimming', '🏊'], ['cooking', '🍳'], ['reading', '📖'], ['writing', '✍️'], ['singing', '🎤'], ['dancing', '💃'],
    ['sleeping', '😴'], ['painting', '🎨'], ['playing the guitar', '🎸'], ['fishing', '🎣'], ['skating', '⛸️'], ['cycling', '🚴'], ['climbing', '🧗'], ['shopping', '🛍️']] },
  { id: 'opposites', name: 'Opposites', level: 'jhs', icon: '↔️', fill: [
    ['The opposite of “hot” is ___.', 'cold', 'warm', 'big', 'new'],
    ['The opposite of “big” is ___.', 'small', 'long', 'tall', 'new'],
    ['The opposite of “new” is ___.', 'old', 'young', 'big', 'short'],
    ['The opposite of “happy” is ___.', 'sad', 'fine', 'tired', 'kind'],
    ['The opposite of “fast” is ___.', 'slow', 'late', 'quick', 'early'],
    ['The opposite of “long” is ___.', 'short', 'small', 'tall', 'wide'],
    ['The opposite of “open” is ___.', 'closed', 'empty', 'full', 'busy'],
    ['The opposite of “early” is ___.', 'late', 'slow', 'fast', 'soon'],
    ['The opposite of “easy” is ___.', 'difficult', 'simple', 'fun', 'busy'],
    ['The opposite of “first” is ___.', 'last', 'second', 'next', 'one']] }
];
