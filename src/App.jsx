import React, { useState, useEffect } from "react";

/* ---------- HELPERS ---------- */

function formatOvers(balls) {
  const o = Math.floor(balls / 6);
  const b = balls % 6;
  return `${o}.${b}`;
}

function getInningsLabel(num) {
  if (num === 1) return "1st Innings";
  if (num === 2) return "2nd Innings";
  if (num === 3) return "3rd Innings";
  return "4th Innings";
}

function createPlayers(list) {
  return list.map((name, i) => ({
    name: name || `Player_${i + 1}`,
    runs: 0,
    balls: 0,
    out: false,
    bowling: { runs: 0, balls: 0, overs: 0, wickets: 0 }
  }));
}

/* ---------- APP ---------- */

export default function App() {
  const [stage, setStage] = useState(1);
  const [playerCount, setPlayerCount] = useState(5);
  const [teamAName, setTeamAName] = useState("");
  const [teamBName, setTeamBName] = useState("");
  const [playersA, setPlayersA] = useState([]);
  const [playersB, setPlayersB] = useState([]);
  const [game, setGame] = useState(null);

  /* ---- LOAD SAVE ---- */
  useEffect(() => {
    const saved = localStorage.getItem("streetTest");
    if (saved) {
      setGame(JSON.parse(saved));
      setStage(3);
    }
  }, []);

  useEffect(() => {
    if (game) {
      localStorage.setItem("streetTest", JSON.stringify(game));
    }
  }, [game]);

  /* ---------- STAGE 1 ---------- */

  if (stage === 1) {
    return (
      <div className="container">
        <h2>Select Players (3–8)</h2>
        <input
          type="number"
          min="3"
          max="8"
          value={playerCount}
          onChange={(e) => setPlayerCount(Number(e.target.value))}
        />
        <button
          onClick={() => {
            setPlayersA(Array(playerCount).fill(""));
            setPlayersB(Array(playerCount).fill(""));
            setStage(2);
          }}
        >
          Next
        </button>
      </div>
    );
  }

  /* ---------- STAGE 2 ---------- */

  if (stage === 2) {
    return (
      <div className="container">
        <h2>Enter Teams & Players</h2>

        <input
          placeholder="Team A Name"
          value={teamAName}
          onChange={(e) => setTeamAName(e.target.value)}
        />

        {playersA.map((p, i) => (
          <input
            key={i}
            placeholder={`Team A Player ${i + 1}`}
            value={playersA[i]}
            onChange={(e) => {
              const copy = [...playersA];
              copy[i] = e.target.value;
              setPlayersA(copy);
            }}
          />
        ))}

        <hr />

        <input
          placeholder="Team B Name"
          value={teamBName}
          onChange={(e) => setTeamBName(e.target.value)}
        />

        {playersB.map((p, i) => (
          <input
            key={i}
            placeholder={`Team B Player ${i + 1}`}
            value={playersB[i]}
            onChange={(e) => {
              const copy = [...playersB];
              copy[i] = e.target.value;
              setPlayersB(copy);
            }}
          />
        ))}

        <button
          onClick={() => {
            setGame({
              teams: {
                A: {
                  name: teamAName || "Team A",
                  players: createPlayers(playersA),
                  innings: [
                    { runs: 0, wickets: 0, balls: 0 },
                    { runs: 0, wickets: 0, balls: 0 }
                  ]
                },
                B: {
                  name: teamBName || "Team B",
                  players: createPlayers(playersB),
                  innings: [
                    { runs: 0, wickets: 0, balls: 0 },
                    { runs: 0, wickets: 0, balls: 0 }
                  ]
                }
              },
              currentTeam: "A",
              currentInningsNumber: 1,
              currentBatsmanIndex: 0,
              currentBowlerIndex: 0
            });
            setStage(3);
          }}
        >
          Start Match
        </button>
      </div>
    );
  }

  /* ---------- GAME LOGIC ---------- */

  if (!game) return null;

  const inningsIndex = game.currentInningsNumber <= 2 ? 0 : 1;
  const battingTeam = game.teams[game.currentTeam];
  const bowlingTeamKey = game.currentTeam === "A" ? "B" : "A";
  const bowlingTeam = game.teams[bowlingTeamKey];

  const innings = battingTeam.innings[inningsIndex];
  const batsman = battingTeam.players[game.currentBatsmanIndex];
  const bowler =
    bowlingTeam.players[game.currentBowlerIndex] ||
    bowlingTeam.players[0];

  /* ---- LEAD / TRAIL ---- */
  function getLeadText() {
    if (game.currentInningsNumber < 2) return null;

    const totalA =
      game.teams.A.innings[0].runs +
      game.teams.A.innings[1].runs;

    const totalB =
      game.teams.B.innings[0].runs +
      game.teams.B.innings[1].runs;

    const diff = totalA - totalB;

    if (diff > 0)
      return `${game.teams.A.name} lead by ${diff} runs`;

    if (diff < 0)
      return `${game.teams.B.name} lead by ${Math.abs(diff)} runs`;

    return "Scores Level";
  }

  /* ---- TARGET ---- */
  function getTarget() {
    if (game.currentInningsNumber !== 4) return null;

    const A1 = game.teams.A.innings[0].runs;
    const A2 = game.teams.A.innings[1].runs;
    const B1 = game.teams.B.innings[0].runs;

    return A1 + A2 - B1 + 1;
  }

  /* ---- RESULT ---- */
  function getResult() {
    if (game.currentInningsNumber !== 4) return null;

    const target = getTarget();
    const score = game.teams.B.innings[1].runs;
    const wickets = game.teams.B.innings[1].wickets;
    const totalPlayers = game.teams.B.players.length;

    if (score >= target) {
      return `${game.teams.B.name} won by ${
        totalPlayers - wickets
      } wickets`;
    }

    if (wickets === totalPlayers && score < target) {
      return `${game.teams.A.name} won by ${
        target - score - 1
      } runs`;
    }

    return null;
  }

  function addRuns(r) {
    const updated = { ...game };

    innings.runs += r;
    innings.balls += 1;

    batsman.runs += r;
    batsman.balls += 1;

    bowler.bowling.runs += r;
    bowler.bowling.balls += 1;

    if (bowler.bowling.balls === 6) {
      bowler.bowling.overs++;
      bowler.bowling.balls = 0;
    }

    setGame(updated);
  }

  function addWicket() {
    const updated = { ...game };

    innings.wickets++;
    innings.balls++;

    batsman.out = true;
    bowler.bowling.wickets++;

    if (game.currentBatsmanIndex + 1 < battingTeam.players.length) {
      updated.currentBatsmanIndex++;
    } else {
      if (game.currentInningsNumber < 4) {
        updated.currentInningsNumber++;
        updated.currentTeam =
          game.currentTeam === "A" ? "B" : "A";
        updated.currentBatsmanIndex = 0;
      }
    }

    setGame(updated);
  }

  function restartMatch() {
    localStorage.removeItem("streetTest");
    window.location.reload();
  }

  /* ---------- UI ---------- */

  return (
    <div className="container">
      <h1>🏏 Street Test Cricket</h1>

      <div className="card">
        <h2>{getInningsLabel(game.currentInningsNumber)}</h2>

        <p>Batting: <strong>{battingTeam.name}</strong></p>
        <p>Bowling: <strong>{bowlingTeam.name}</strong></p>

        <h3>{innings.runs}/{innings.wickets}</h3>
        <p>Overs: {formatOvers(innings.balls)}</p>

        {getLeadText() && (
          <p>{getLeadText()}</p>
        )}

        <hr />

        <h3>Current Batsman</h3>
        <p>{batsman.name} - {batsman.runs} ({batsman.balls})</p>

        <h3>Current Bowler</h3>
        <p>{bowler.name}</p>
        <p>Overs: {bowler.bowling.overs}.{bowler.bowling.balls}</p>
        <p>Runs: {bowler.bowling.runs}</p>
        <p>Wickets: {bowler.bowling.wickets}</p>

        {getTarget() && (
          <p>
            Target: {getTarget()} | Need{" "}
            {getTarget() - game.teams.B.innings[1].runs} runs
          </p>
        )}

        {getResult() && (
          <h2 className="result">{getResult()}</h2>
        )}
      </div>

      <div className="controls">
        {[0, 1, 2, 4, 6].map((n) => (
          <button key={n} onClick={() => addRuns(n)}>
            {n}
          </button>
        ))}
        <button className="wicket" onClick={addWicket}>
          Wicket
        </button>
      </div>

      <button className="restart" onClick={restartMatch}>
        Restart Match
      </button>
    </div>
  );
}
