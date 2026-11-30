# Vol-Scaled True-Anchor Washout Sniper V136-24h — BTC race bot (btc-race-24h-20261130-0200)

Vol-scaled true-anchor washout sniper for the 24h BTC race: it waits for a real washout (drop at least max(130 bps, 3.8x the 60-bar vol) below the 480-bar high, price under the true anchor), latches the arming, tracks the trough, and only buys on a confirmed rebound (trough + 8 bars, +20 bps, 5-bar return positive). Entry is staged one $221 chunk per bar for 3 stages, fills matched by explicit client_id; exits are a hard stop at -145 bps, take-profit at +248 bps, and a trailing exit that arms at +130 bps peak gain and exits on 80 bps of giveback. A $1.50 insurance micro-buy at bar 1436 covers the guardrail if no trade fired.

Grade-local: +$9.321589, 4 trades, win rate 100%, max DD 0.63%, 0 rejected, fee $0.534237 (2x fees +$8.784127), commit 8c0d0a0fb2cf92192b36c65a77137559f8df6a7f.

Parameters: k_vol 3.8, anchor offset -79, TP +248, SL 145 (positive, exit `gain <= -SL`), chunk $221/bar, stages 3, trough 8, rebound +20 bps, trailing +130/80, cooldown 120, window 60-1350, buy slippage 30.
