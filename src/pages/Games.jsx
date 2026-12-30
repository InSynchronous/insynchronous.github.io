import { Link } from 'react-router-dom'
import '../styles/games.css'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'

const games = [
  {
    to: '/tictactoe/',
    title: 'Tic-tac-toe',
    note: '3×3. First to three in a row. Runs over WebRTC with a room code.',
    tags: ['peer-to-peer'],
  },
  {
    to: '/connect4/',
    title: 'Connect 4',
    note: '7×6. Drop pieces, first to four in any direction. Same room-code setup.',
    tags: ['peer-to-peer'],
  },
  {
    to: '/chess/',
    title: 'Chess',
    note: '8×8. Full legal move checking, clocks from bullet to rapid. Bots, room code, or local pass-and-play.',
    tags: ['peer-to-peer'],
  },
  {
    to: '/tower-defence/',
    title: 'Tower Defence',
    note: 'Hold the serpentine path. Spend gold on dart, cannon, frost, and sniper towers, pop endless waves, don’t let them reach the base.',
  },
  {
    to: '/wave/',
    title: 'Wave',
    note: 'Geometry Dash wave, endless. Hold to climb, release to dive. One input, rising speed, best score saved locally.',
  },
  {
    to: '/soccer/',
    title: 'Soccer',
    note: 'Hold and drag to move, run into the ball to dribble, release to flick the shot. First to five against the CPU.',
  },
  {
    to: '/carrom/',
    title: 'Carrom',
    note: 'Striker, coins, pockets. Slide the striker along the baseline, pull back to shoot, pocket your colour and cover the queen. Two players on one screen, vs the bot, or peer-to-peer with a room code.',
    tags: ['peer-to-peer'],
  },
  {
    to: '/2048/',
    title: '2048',
    note: '4×4. Slide and merge matching tiles, chase 2048, keep going after you hit it. Solo, score saved locally.',
  },
  {
    to: '/snake/',
    title: 'Snake',
    note: '17×17. Eat, grow, and don’t bite yourself. Arrow keys, WASD, swipe, or the on-screen pad. Solo, best score saved locally.',
  },
  {
    href: '/blackjack/',
    title: 'Blackjack',
    note: 'Six decks against the dealer. Hit or stand, dealer stands on all 17s, blackjack pays 3:2. Bet chips, keep a bankroll.',
  },
]

export default function Games() {
  return (
    <>
      <Navbar />
      <main id="main" className="page">
        <div className="wrap">
          <Reveal immediate>
            <p className="kicker">
              <span className="kicker-rule" />
              games
            </p>
            <h1 className="page-title">Games</h1>
            <p className="page-sub">
              No accounts. Most are two player and peer-to-peer: pick one and
              share the room code. Chess adds bots, local pass-and-play, and time
              controls. 2048 and Snake are solo.
            </p>
          </Reveal>

          <div className="games-grid">
            {games.map((g, i) => (
              <Reveal key={g.href || g.to} delay={0.05 * i}>
                {g.href ? (
                  <a href={g.href} className="ttt-panel games-card">
                    <h2 className="ttt-heading games-title">
                      {g.title}
                      {g.tags?.map((t) => (
                        <span key={t} className="games-tag">
                          #{t}
                        </span>
                      ))}
                    </h2>
                    <p className="ttt-note">{g.note}</p>
                    <span className="more-link">Play →</span>
                  </a>
                ) : (
                  <Link to={g.to} className="ttt-panel games-card">
                    <h2 className="ttt-heading games-title">
                      {g.title}
                      {g.tags?.map((t) => (
                        <span key={t} className="games-tag">
                          #{t}
                        </span>
                      ))}
                    </h2>
                    <p className="ttt-note">{g.note}</p>
                    <span className="more-link">Play →</span>
                  </Link>
                )}
              </Reveal>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
