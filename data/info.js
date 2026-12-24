// District and tehsil details. Edit names and text here.
window.INFO = {
  divisions: ['Muzaffarabad', 'Poonch', 'Mirpur'],
  // Jammu & Kashmir districts in Kashmir Division; the others are in Jammu Division
  kashmir: ['anantnag', 'bandipora', 'baramulla', 'budgam', 'ganderbal', 'kulgam', 'kupwara', 'pulwama', 'shopian', 'srinagar'],
  // pop: 2023 census, rounded to the nearest thousand. area: km2
  districts: {
    neelum: { n: 'Neelum Valley', u: 'وادی نیلم', div: 'Muzaffarabad', hq: 'Athmuqam', pop: 222000, area: 3621, t: 'The largest and highest district, a long forested valley following the Neelum River. Known for Sharda and its ancient temple ruins, Kel, Arang Kel, Taobat and Ratti Gali Lake.' },
    muzaffarabad: { n: 'Muzaffarabad', u: 'مظفرآباد', div: 'Muzaffarabad', hq: 'Muzaffarabad', pop: 704000, area: 1642, t: 'The capital district. The Neelum and Jhelum rivers join at Domel in Muzaffarabad city, below the Red Fort, with Pir Chinasi rising above.' },
    jhelum: { n: 'Jhelum Valley', u: 'وادی جہلم', div: 'Muzaffarabad', hq: 'Hattian Bala', pop: 257000, area: 854, t: 'Also called Hattian Bala. The Jhelum River enters Azad Kashmir here at Chakothi. Leepa Valley, famous for rice terraces and wooden houses, lies over the ridge to the north.' },
    bagh: { n: 'Bagh', u: 'باغ', div: 'Poonch', hq: 'Bagh', pop: 437000, area: 770, t: 'Green hill country whose name means “garden”. Visitors come for Ganga Choti, Sudhan Gali and the pine forests around Dhirkot.' },
    haveli: { n: 'Haveli', u: 'حویلی', div: 'Poonch', hq: 'Forward Kahuta', pop: 171000, area: 598, t: 'The least populated district, set in high country along the Line of Control near the Haji Pir Pass.' },
    poonch: { n: 'Poonch', u: 'پونچھ', div: 'Poonch', hq: 'Rawalakot', pop: 545000, area: 855, t: 'Centred on Rawalakot, a saucer-shaped valley ringed by hills. Banjosa Lake and the Toli Pir ridge are its best-known sights.' },
    sudhnoti: { n: 'Sudhnoti', u: 'سدھنوتی', div: 'Poonch', hq: 'Pallandri', pop: 314000, area: 569, t: 'The smallest district by area, with its headquarters at Pallandri above the Jhelum River. Trarkhel, Baloch and Mang are its other tehsils.' },
    kotli: { n: 'Kotli', u: 'کوٹلی', div: 'Mirpur', hq: 'Kotli', pop: 804000, area: 1862, t: 'The most populated district, on the Poonch River. Known for the hot springs at Tatta Pani and the wide valley of Khuiratta.' },
    mirpur: { n: 'Mirpur', u: 'میرپور', div: 'Mirpur', hq: 'Mirpur', pop: 442000, area: 1010, t: 'Built beside Mangla Lake after the dam covered the old town. Many families here have close ties with Britain.' },
    bhimber: { n: 'Bhimber', u: 'بھمبر', div: 'Mirpur', hq: 'Bhimber', pop: 439000, area: 1516, t: 'The southern gateway, where the plains meet the first hills. The old Mughal road to Kashmir passed this way, and Baghsar Fort overlooks the Samahni Valley.' }
  },
  tehsils: {
    athmuqam: ['Athmuqam', 'اٹھمقام'], sharda: ['Sharda', 'شاردہ'],
    muzaffarabad: ['Muzaffarabad', 'مظفرآباد'], naseerabad: ['Naseerabad (Pattika)', 'نصیرآباد'],
    hattian: ['Hattian Bala', 'ہٹیاں بالا'], chikkar: ['Chikkar', 'چکار'], leepa: ['Leepa', 'لیپہ'],
    bagh: ['Bagh', 'باغ'], dhirkot: ['Dhirkot', 'دھیرکوٹ'], harighel: ['Harighel', 'ہاڑی گہل'], rera: ['Rera', 'ریڑہ'], birpani: ['Birpani', 'بیرپانی'],
    haveli: ['Haveli (Forward Kahuta)', 'حویلی'], khurshidabad: ['Khurshidabad', 'خورشیدآباد'], mumtazabad: ['Mumtazabad', 'ممتازآباد'],
    rawalakot: ['Rawalakot', 'راولاکوٹ'], hajira: ['Hajira', 'ہجیرہ'], abbaspur: ['Abbaspur', 'عباسپور'], thorar: ['Thorar', 'تھوراڑ'],
    pallandri: ['Pallandri', 'پلندری'], baloch: ['Baloch', 'بلوچ'], mang: ['Mang', 'منگ'], trarkhel: ['Trarkhel', 'تراڑکھل'],
    kotli: ['Kotli', 'کوٹلی'], khuiratta: ['Khuiratta', 'کھوئی رٹہ'], nakial: ['Fatehpur Thakiala (Nakial)', 'فتح پور تھکیالہ'], sehnsa: ['Sehnsa', 'سہنسہ'], charhoi: ['Charhoi', 'چڑہوئی'], duliah: ['Duliah Jattan', 'دولیاہ جٹاں'],
    mirpur: ['Mirpur', 'میرپور'], dadyal: ['Dadyal', 'ڈڈیال'], islamgarh: ['Islamgarh (Chakswari)', 'اسلام گڑھ'],
    bhimber: ['Bhimber', 'بھمبر'], barnala: ['Barnala', 'برنالہ'], samahni: ['Samahni', 'سماہنی']
  }
};
