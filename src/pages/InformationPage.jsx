import { Link, useLocation, useParams } from 'react-router-dom'

const pages = {
  home: {
    eyebrow: 'VIRGIN HOTELS NEW ORLEANS',
    title: 'Welcome to your pad in the city.',
    intro: 'Get ready for food, festivals and all that jazz. Settle into the Warehouse District, then let the Big Easy take it from there.',
    image: 'https://images.unsplash.com/photo-1515238152791-8216bfdf89a7?auto=format&fit=crop&w=2000&q=85',
    cta: ['DISCOVER OUR HOTEL', '/new-orleans/the-hotel'],
    cards: [
      ['Sleep', 'Sweet dreams in our thoughtfully designed Chambers and Suites.', '/new-orleans/stay'],
      ['Eat & drink', 'A menu as diverse as New Orleans, with a seat for every occasion.', '/new-orleans/eat-drink'],
      ['Happenings', 'Live music, good company and a little something unexpected.', '/new-orleans/entertainment'],
    ],
  },
  'the-hotel': {
    eyebrow: 'MEET YOUR NEW ORLEANS HOTEL',
    title: 'A new kind of New Orleans stay.',
    intro: 'A lively home base in the Warehouse District, thoughtfully designed for making the most of every moment in the city.',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=2000&q=85',
    cta: ['BOOK YOUR STAY', '/new-orleans/reservations/'],
    cards: [
      ['The Commons Club', 'A gathering place for dining, drinks and time well spent.', '/new-orleans/eat-drink'],
      ['The Pool Club', 'Take in the city from above with a rooftop pool and bar.', '/new-orleans/eat-drink'],
      ['Find your way', 'Make the Warehouse District your starting point.', '/new-orleans/find-us'],
    ],
  },
  stay: {
    eyebrow: 'SLEEP',
    title: 'Sweet dreams.',
    intro: 'Our Chambers and Suites are designed to feel like your own place in the city—with a little extra room to do your thing.',
    image: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=2000&q=85',
    cta: ['FIND YOUR ROOM', '/new-orleans/reservations/'],
    cards: [
      ['Chamber King', 'A king bed, separate dressing area and a comfortable spot to unwind.', '/new-orleans/reservations/'],
      ['Chamber Double', 'Two queen beds and room for your favorite people.', '/new-orleans/reservations/'],
      ['Suites', 'Stretch out and settle in with a separate living room.', '/new-orleans/reservations/'],
    ],
  },
  'hotel-offers': {
    eyebrow: 'MAKE YOUR STAY GO FURTHER',
    title: 'A little something extra.',
    intro: 'Find an offer for your kind of getaway, from a longer stay in the city to member-only rates with The Know.',
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=2000&q=85',
    cta: ['CHECK AVAILABILITY', '/new-orleans/reservations/'],
    cards: [
      ['The Know', 'Member rates, upgrades, Virgin Points and thoughtful touches.', '/the-know/'],
      ['Stay a little longer', 'Make more time for your favorite corners of New Orleans.', '/new-orleans/reservations/'],
      ['Book direct', 'Plan your next stay right here with our local demo booking flow.', '/new-orleans/reservations/'],
    ],
  },
  'eat-drink': {
    eyebrow: 'COME HUNGRY',
    title: 'A table for every taste.',
    intro: 'A menu as diverse as New Orleans. Make time for Commons Club, rooftop drinks at The Pool Club and a few bites in between.',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2000&q=85',
    cta: ['PLAN A VISIT', '/new-orleans/entertainment'],
    cards: [
      ['Commons Club', 'Come together over a seasonal menu and a well-made cocktail.', '/new-orleans/entertainment'],
      ['The Pool Club', 'Rooftop views, refreshing drinks and sunny-day energy.', '/new-orleans/entertainment'],
      ['Funny Library Coffee Shop', 'Find your next read and your next cup of coffee.', '/new-orleans/entertainment'],
    ],
  },
  'meetings-events': {
    eyebrow: 'GATHER YOUR PEOPLE',
    title: 'Meetings with a little more personality.',
    intro: 'Bring people together in the heart of the Warehouse District. Flexible spaces, thoughtful planning and a distinctly New Orleans backdrop.',
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=2000&q=85',
    cta: ['GET IN TOUCH', '/new-orleans/find-us'],
    cards: [
      ['Meetings', 'Fresh thinking and flexible spaces for your next gathering.', '/new-orleans/find-us'],
      ['Private dining', 'Make the occasion your own with food and drinks to match.', '/new-orleans/eat-drink'],
      ['Plan your event', 'Tell our team a little about what you have in mind.', '/new-orleans/find-us'],
    ],
  },
  weddings: {
    eyebrow: 'SAY I DO IN THE BIG EASY',
    title: 'Your day, your kind of magic.',
    intro: 'Celebrate your way in a city made for making memories. Our team can help you bring all the thoughtful details together.',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=2000&q=85',
    cta: ['START PLANNING', '/new-orleans/find-us'],
    cards: [
      ['The celebration', 'A stylish setting for the people who make your day.', '/new-orleans/find-us'],
      ['Stay together', 'Keep your favorite people close with a group stay.', '/new-orleans/reservations/'],
      ['The details', 'Let our events team help make the day feel like you.', '/new-orleans/find-us'],
    ],
  },
  entertainment: {
    eyebrow: 'HAPPENINGS',
    title: 'Good things happen here.',
    intro: 'Grab your dancing shoes, throw on something sparkly and get amped for live music, delicious bites and easy evenings.',
    image: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=2000&q=85',
    cta: ['BOOK A STAY', '/new-orleans/reservations/'],
    cards: [
      ['Not Your Common Brunch', 'Commons Club · Saturdays & Sundays', '/new-orleans/eat-drink'],
      ['Happy Hour', 'Commons Club · Weekdays', '/new-orleans/eat-drink'],
      ['Shag Room Sessions', 'Commons Club · Select Wednesdays', '/new-orleans/eat-drink'],
    ],
  },
  'find-us': {
    eyebrow: 'FIND US',
    title: 'Right where you want to be.',
    intro: 'In the Warehouse District, the heart and soul of New Orleans. The French Quarter and Garden District are just minutes away.',
    image: 'https://images.unsplash.com/photo-1501466044931-62695aada8e9?auto=format&fit=crop&w=2000&q=85',
    cta: ['BOOK YOUR STAY', '/new-orleans/reservations/'],
    cards: [
      ['Address', '550 Baronne Street, New Orleans, Louisiana 70113', 'https://maps.google.com/?q=Virgin+Hotels+New+Orleans'],
      ['Reservations', '303-257-4241', 'tel:3032574241'],
      ['Say hello', 'Questions about a stay or an event? Our team is happy to help.', 'mailto:neworleans@virginhotels.com'],
    ],
  },
  faqs: {
    eyebrow: 'HERE TO HELP',
    title: 'Frequently asked questions.',
    intro: 'A few useful details for planning your stay at Virgin Hotels New Orleans.',
    faqs: [
      ['Where is the hotel?', 'You’ll find us at 550 Baronne Street in the Warehouse District, close to the French Quarter and the city’s streetcar lines.'],
      ['How do I make a reservation?', 'Use the date and guest selector on our reservations page to send a reservation request. The site does not check live hotel inventory.'],
      ['What time can I check in and out?', 'Check-in and check-out times can vary. Please call the hotel directly to confirm current details for an actual stay.'],
      ['Can I change my reservation?', 'Sign in to view or cancel a reservation request, or contact the hotel about a confirmed stay.'],
      ['Is this the official hotel website?', 'No. This is an independent educational website recreation. It does not accept reservations or payments.'],
    ],
  },
  'the-know': {
    eyebrow: 'A MORE REWARDING STAY',
    title: 'Get in The Know.',
    intro: 'Member rates, room upgrades, Virgin Points and thoughtful touches. This page is an independent demonstration; membership is not available here.',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=2000&q=85',
    cta: ['EXPLORE YOUR STAY', '/new-orleans/reservations/'],
    cards: [
      ['Member rates', 'Enjoy special rates when booking as a member.', '/new-orleans/hotel-offers'],
      ['Personal touches', 'A stay that feels a little more like your own.', '/new-orleans/the-hotel'],
      ['Virgin Points', 'More ways to make the most of your travels.', '/new-orleans/hotel-offers'],
    ],
  },
  careers: {
    eyebrow: 'CAREERS',
    title: 'Come make good things happen.',
    intro: 'Virgin Hotels brings personality, thoughtful service and a sense of fun to every stay. This recreation does not process job applications.',
    cards: [['Explore Virgin Hotels', 'Visit the official Virgin Hotels website for current career information.', 'https://virginhotels.com/']],
  },
  'privacy-policy': {
    eyebrow: 'THE LEGAL BITS',
    title: 'Privacy policy.',
    intro: 'Account details and reservation requests are stored in the site database. Passwords are securely hashed, and email verification is required.',
    cards: [['Account security', 'Use a unique password and verify your email address. Reservation requests are visible only to the account that created them.', '/my-account']],
  },
  'terms-and-conditions': {
    eyebrow: 'THE LEGAL BITS',
    title: 'Terms & conditions.',
    intro: 'This independent website is not affiliated with or endorsed by Virgin Hotels. Reservation requests are stored by this site and do not confirm live hotel inventory or process payment.',
    cards: [['Reservation requests', 'Requests can be viewed or cancelled from your account. Contact the hotel directly about confirmed stays.', '/new-orleans/reservations/']],
  },
  accessibility: {
    eyebrow: 'THE LEGAL BITS',
    title: 'Accessibility.',
    intro: 'We aim to make this independent recreation usable with keyboard navigation, clear focus indicators, responsive layouts and accessible form labels.',
    cards: [['Need help?', 'Call 303-257-4241 for accessibility details about an actual stay.', 'tel:3032574241']],
  },
  app: {
    eyebrow: 'THE APP',
    title: 'Your stay, at your fingertips.',
    intro: 'The Virgin Hotels app helps guests manage the details of a stay. This recreation does not collect app or account information.',
    cards: [['Mobile app', 'Visit the official Virgin Hotels website for current app information.', 'https://virginhotels.com/']],
  },
  account: {
    eyebrow: 'YOUR ACCOUNT',
    title: 'Manage your account.',
    intro: 'Sign in to view your account details and reservation requests.',
    cards: [
      ['Sign in', 'Access your account and manage your reservation requests.', '/my-account'],
      ['Plan a stay', 'Send a reservation request for your selected dates.', '/new-orleans/reservations/'],
      ['Privacy', 'Learn how account details and reservation requests are handled.', '/privacy-policy'],
    ],
  },
}

function ContentCard({ title, body, to, image }) {
  const isExternal = to.startsWith('http') || to.startsWith('tel:') || to.startsWith('mailto:')
  const content = (
    <>
      {image && <div className="info-card-image" style={{ backgroundImage: `url("${image}")` }} />}
      <div className="info-card-copy"><h2>{title}</h2><p>{body}</p><span>DISCOVER <b aria-hidden="true">↗</b></span></div>
    </>
  )

  return isExternal
    ? <a className="info-card" href={to}>{content}</a>
    : <Link className="info-card" to={to}>{content}</Link>
}

export default function InformationPage({ page: pageOverride }) {
  const { page: routePage } = useParams()
  const location = useLocation()
  const pathname = location.pathname.replace(/\/+$/, '')
  const key = pageOverride || (pathname === '/new-orleans' || pathname === '/new-orleans/' ? 'home' : routePage)
    || (pathname === '/the-know' ? 'the-know' : undefined)
  const page = pages[key] || pages['not-found']
  const homePage = key === 'home'

  if (!page && !pages['not-found']) {
    return (
      <section className="info-hero info-hero-error">
        <span className="section-eyebrow">VIRGIN HOTELS NEW ORLEANS</span>
        <h1>That page has wandered off.</h1>
        <p>Let’s get you back to somewhere good.</p>
        <Link className="button button-red" to="/new-orleans/">BACK TO THE HOTEL</Link>
      </section>
    )
  }

  return (
    <>
      <section className={`info-hero${homePage ? ' info-hero-home' : ''}`} style={page.image ? { '--hero-image': `url("${page.image}")` } : undefined}>
        <div className="info-hero-copy">
          <span className="section-eyebrow">{page.eyebrow}</span>
          <h1>{page.title}</h1>
          <p>{page.intro}</p>
          {page.cta && <Link className="button button-red" to={page.cta[1]}>{page.cta[0]}</Link>}
        </div>
      </section>
      {page.faqs && (
        <section className="faq-section">
          {page.faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}<span aria-hidden="true">+</span></summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>
      )}
      {page.cards && (
        <section className="info-card-section">
          <div className="section-title-row">
            <span className="section-eyebrow">{homePage ? 'MAKE YOURSELF AT HOME' : 'EXPLORE'}</span>
            {homePage && <h2>Make the most of your time in the city.</h2>}
          </div>
          <div className="info-card-grid">
            {page.cards.map(([title, body, to], index) => (
              <ContentCard
                key={title}
                title={title}
                body={body}
                to={to}
                image={homePage ? [
                  'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=80',
                  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80',
                  'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=80',
                ][index] : undefined}
              />
            ))}
          </div>
        </section>
      )}
      <section className="info-reserve-cta">
        <span className="section-eyebrow">MAKE IT A STAY</span>
        <h2>Find your place in the city.</h2>
        <Link className="button button-outline" to="/new-orleans/reservations/">BOOK YOUR STAY</Link>
      </section>
    </>
  )
}
