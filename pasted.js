/**
 * ENHANCED SPORTS BETTING ANALYZER v7.0 (GEMI - Dynamic Grouping & Optimization)
 * ==============================================================================
 * Features:
 * - Dynamic Standings Parsing (Auto-detect Groups vs Single Table)
 * - Strict JSON Schema Compliance
 * - Optimized VM Context Parsing
 * - Max Packet Limit (5)
 * - Full Data Extraction (Fixtures, Goal Matrix, Odds, H2H)
 */

const WebSocket = require('ws');
const { gunzip } = require('zlib');
const { promisify } = require('util');
const gunzipAsync = promisify(gunzip);
const fs = require('fs');
const axios = require('axios');
const vm = require('vm');
const _ = require('lodash');
const { put, del } = require('@vercel/blob');

// ============================================================
// CONFIGURATION
// ============================================================
const CONFIG = {
    WS_URL: 'wss://ws5.prosportslive.net:8887/fnOddsGen',
    STATS_BASE_URL: 'http://www.stats888.com',
    MAX_TIMEOUT: 60000,
    DISCONNECT_DELAY: 5000,
    FETCH_RETRIES: 3,
    FETCH_DELAY: 500,
    SCRAPE_CONCURRENCY: 5,
    OUTPUT_DIR: './output',
    MAX_PACKETS: 5 // Stop after 5 packets
};

// Global State
let processedMatches = {}; // Map matchId -> matchObject
let uniqueLeagues = new Map(); // Map leagueId -> leagueObject
let disconnectTimer = null;
let isFinished = false;
let dataReceivedCount = 0;

// ============================================================
// UTILITY FUNCTIONS (OPTIMIZED)
// ============================================================

function safeParseFloat(val) {
    if (val === null || val === undefined || val === '') return null;
    const parsed = parseFloat(val);
    return isNaN(parsed) ? null : parsed;
}

function safeParseInt(val) {
    if (val === null || val === undefined || val === '') return 0;
    const parsed = parseInt(val, 10);
    return isNaN(parsed) ? 0 : parsed;
}

function parsePercent(val) {
    if (!val) return "0%";
    const str = val.toString();
    return str.includes('%') ? str : `${str}%`;
}

function normalizeOdds(val) {
    if (!val) return null;
    let floatVal = parseFloat(val);
    if (isNaN(floatVal)) return null;
    // Standardize odds (e.g., 185 -> 1.85)
    if (floatVal > 100) return parseFloat((floatVal / 100).toFixed(2));
    if (floatVal > 20) return parseFloat((floatVal / 10).toFixed(2)); // Handle 20+ cases carefully
    return floatVal;
}

function getHandicapDisplay(line, isGive) {
    const absLine = Math.abs(line);
    const lineStr = absLine.toString(); 
    return isGive === 1 ? `${lineStr} : 0` : `0 : ${lineStr}`;
}

// ============================================================
// WEBSOCKET DATA PARSER
// ============================================================

function parseWebSocketMatch(matchData, leagueInfo) {
    const isGive = parseInt(matchData[9]) || 1;
    
    // --- FULL TIME ODDS ---
    const fullTime = {
        moneyline: {
            home: normalizeOdds(matchData[30]),
            draw: normalizeOdds(matchData[31]),
            away: normalizeOdds(matchData[32])
        },
        handicap: [],
        overUnder: [],
        oddEven: {
            odd: normalizeOdds(matchData[28]),
            even: normalizeOdds(matchData[29])
        }
    };

    if (matchData[22] !== undefined) {
        const line = parseFloat(matchData[22]);
        fullTime.handicap.push({
            handicap: line,
            homeHandicap: isGive === 1 ? -Math.abs(line) : Math.abs(line),
            awayHandicap: isGive === 1 ? Math.abs(line) : -Math.abs(line),
            display: getHandicapDisplay(line, isGive),
            homeOdds: normalizeOdds(matchData[24]),
            awayOdds: normalizeOdds(matchData[25]),
            format: "asian",
            favoredSide: isGive === 1 ? "home" : "away",
            isMainLine: true
        });
    }

    if (matchData[23] !== undefined) {
        fullTime.overUnder.push({
            line: parseFloat(matchData[23]),
            display: matchData[23].toString(),
            overOdds: normalizeOdds(matchData[26]),
            underOdds: normalizeOdds(matchData[27])
        });
    }

    // --- FIRST HALF ODDS ---
    const firstHalf = {
        moneyline: {
            home: normalizeOdds(matchData[47]),
            draw: normalizeOdds(matchData[48]),
            away: normalizeOdds(matchData[49])
        },
        handicap: [],
        overUnder: [],
        oddEven: {
            odd: normalizeOdds(matchData[45]),
            even: normalizeOdds(matchData[46])
        }
    };

    if (matchData[39] !== undefined) {
        const line = parseFloat(matchData[39]);
        firstHalf.handicap.push({
            handicap: line,
            homeHandicap: isGive === 1 ? -Math.abs(line) : Math.abs(line),
            awayHandicap: isGive === 1 ? Math.abs(line) : -Math.abs(line),
            display: getHandicapDisplay(line, isGive),
            homeOdds: normalizeOdds(matchData[41]),
            awayOdds: normalizeOdds(matchData[42]),
            format: "asian",
            favoredSide: isGive === 1 ? "home" : "away",
            isMainLine: true
        });
    }

    if (matchData[40] !== undefined) {
        firstHalf.overUnder.push({
            line: parseFloat(matchData[40]),
            display: matchData[40].toString(),
            overOdds: normalizeOdds(matchData[43]),
            underOdds: normalizeOdds(matchData[44])
        });
    }

    const cleanName = (str) => (str || "").replace(/<[^>]+>/g, '').trim();

    return {
        matchId: parseInt(matchData[0]),
        leagueId: parseInt(leagueInfo[0]),
        league: {
            leagueId: parseInt(leagueInfo[0]),
            name: cleanName(leagueInfo[1]),
            shortName: null,
            countryCode: null,
            tier: null,
            stage: "Regular", // Default, will be updated by scraper if possible
            source: "stats888"
        },
        homeTeam: cleanName(matchData[13]),
        awayTeam: cleanName(matchData[14]),
        homeTeamId: matchData[11]?.toString(),
        awayTeamId: matchData[12]?.toString(),
        matchTime: matchData[5],
        matchDate: matchData[4],
        kickoffTimestamp: parseInt(matchData[2]) * 1000,
        status: cleanName(matchData[3]) || "PRE_MATCH",
        minute: parseInt(matchData[6]) || null,
        isGive: isGive,
        score: {
            home: parseInt(matchData[15]) || 0,
            away: parseInt(matchData[16]) || 0,
            halfTime: {
                home: parseInt(matchData[17]),
                away: parseInt(matchData[18])
            }
        },
        redCards: {
            home: parseInt(matchData[19]) || 0,
            away: parseInt(matchData[20]) || 0
        },
        fullTime,
        firstHalf,
        statsId: matchData[53]?.toString(),
        statsUrl: `http://www.stats888.com/Stat/${matchData[53]}.html`,
        stats: null, // Scraper will fill this
        lastUpdated: new Date().toISOString(),
        sourceIds: {
            stats888: matchData[53]?.toString(),
            websocketMatchId: parseInt(matchData[0]),
            leagueId: parseInt(leagueInfo[0])
        }
    };
}

// ============================================================
// ENHANCED STATS SCRAPER
// ============================================================
class EnhancedStatsScraper {
    constructor() {
        this.baseUrl = CONFIG.STATS_BASE_URL;
        this.timeout = 15000;
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        };
        this.cache = new Map();
    }

    async fetchPage(url, retries = CONFIG.FETCH_RETRIES) {
        for (let i = 0; i < retries; i++) {
            try {
                if (this.cache.has(url)) return this.cache.get(url);
                const response = await axios.get(url, { headers: this.headers, timeout: this.timeout });
                this.cache.set(url, response.data);
                return response.data;
            } catch (error) {
                if (i === retries - 1) return null;
                await new Promise(r => setTimeout(r, CONFIG.FETCH_DELAY * (i + 1)));
            }
        }
        return null;
    }

    parseJS(str) {
        if (!str) return null;
        try {
            const sandbox = { result: null };
            vm.createContext(sandbox);
            vm.runInContext(`result = ${str}`, sandbox, { timeout: 2000 });
            return sandbox.result;
        } catch (e) {
            // Fallback: try basic JSON parse if strict JS fails
            try { return JSON.parse(str); } catch(e2) { return null; }
        }
    }

    extractVariables(html) {
        if (!html) return null;
        const vars = {};
        
        // Precise Regex to capture JS Objects ending with ;
        const patterns = {
            gameInfo: /var\s+gameInfo\s*=\s*(\{[\s\S]*?\});/,
            standings: /var\s+gameStanding\s*=\s*(\{[\s\S]*?\});/,
            oddsStatistics: /var\s+gameOddsway\s*=\s*(\{[\s\S]*?\});/,
            gamehistory: /var\s+gamehistory\s*=\s*(\{[\s\S]*?\});/,
            gameTeamHistory: /var\s+gameTeamHistory\s*=\s*(\{[\s\S]*?\});/,
            gameTeamStats: /var\s+gameTeamStats\s*=\s*(\{[\s\S]*?\});/,
            gameTeamFixture: /var\s+gameTeamFixture\s*=\s*(\{[\s\S]*?\});/
        };

        for (const [key, pattern] of Object.entries(patterns)) {
            const match = html.match(pattern);
            if (match && match[1]) {
                vars[key] = this.parseJS(match[1]);
            }
        }
        return vars;
    }

    async scrapeMatch(matchId, baseMatchData) {
        const url = `${this.baseUrl}/Stat/${matchId}.html`;
        const html = await this.fetchPage(url);
        
        if (!html) return null;

        const raw = this.extractVariables(html);
        if (!raw?.gameInfo) return null;

        return this.processScrapedData(raw, baseMatchData);
    }

    processScrapedData(raw, baseMatchData) {
        const { gameInfo, standings, oddsStatistics, gamehistory, gameTeamHistory, gameTeamStats, gameTeamFixture } = raw;

        // 1. Process League Data (Update Global Map)
        this.processLeagueData(gameInfo, standings, oddsStatistics, baseMatchData.league.leagueId);

        // 2. Build detailed match stats
        return {
            matchInfo: {
                time: gameInfo.time ? new Date(parseInt(gameInfo.time)).toISOString() : null,
                league: gameInfo.mname,
                leagueId: gameInfo.mid,
                leagueColor: gameInfo.mcolor,
                neutral: gameInfo.neutral === "1",
                matchIssue: gameInfo.missue,
                oddsType: gameInfo.oddstype,
                oddsId: gameInfo.oddsid,
                lastUpdated: gameInfo.updatedtime,
                channel: gameInfo.channel,
                homeTeam: {
                    id: gameInfo.taid,
                    name: gameInfo.taname,
                    rank: gameInfo.tarank || null,
                    logo: true,
                    formData: gameInfo.tadata
                },
                awayTeam: {
                    id: gameInfo.tbid,
                    name: gameInfo.tbname,
                    rank: gameInfo.tbrank || null,
                    logo: true,
                    formData: gameInfo.tbdata
                }
            },
            lineMovement: {
                opening: parseFloat(gameInfo.m_early || gameInfo.s2_early) || null,
                current: parseFloat(gameInfo.handicap),
                movement: 0,
                direction: "stable",
                pressure: 0,
                isSharpMove: false
            },
            context: {
                weatherIndex: safeParseInt(gameInfo.weather),
                weatherText: null,
                temperature: gameInfo.temperature,
                venueType: gameInfo.neutral === "1" ? "neutral" : "home",
                broadcast: gameInfo.channel
            },
            h2h: this.parseH2H(gamehistory, gameInfo.taid, gameInfo.tbid),
            homeTeam: this.parseTeamData(gameInfo.taid, gameInfo.taname, "A", gameTeamHistory, gameTeamStats, gameTeamFixture),
            awayTeam: this.parseTeamData(gameInfo.tbid, gameInfo.tbname, "B", gameTeamHistory, gameTeamStats, gameTeamFixture),
            historicalOdds: {
                fullTime: {
                    handicap: gamehistory?.probability?.handFull || {},
                    overUnder: gamehistory?.probability?.ouFull || {}
                },
                halfTime: {
                    handicap: gamehistory?.probability?.handHalf || {},
                    overUnder: gamehistory?.probability?.ouHalf || {}
                },
                consensus: {
                    avgHandicapHome: null,
                    avgHandicapAway: null,
                    marketEfficiency: 0.96
                }
            }
        };
    }

    processLeagueData(gameInfo, standings, oddsStats, wsLeagueId) {
        const leagueId = wsLeagueId;
        const existing = uniqueLeagues.get(leagueId) || {};

        const leagueData = {
            leagueId: leagueId,
            leagueName: gameInfo.mname,
            country: "", 
            season: "",
            stage: existing.stage || "Regular",
            standings: {
                groups: this.parseStandings(standings) // KEY: Dynamic Grouping
            },
            leagueStats: this.parseLeagueStats(standings),
            oddsStatistics: this.parseOddsStats(oddsStats),
            matches: [] // Container for matches
        };

        uniqueLeagues.set(leagueId, leagueData);
    }

    // --- KEY FEATURE: Dynamic Standings Parsing ---
    parseStandings(standingsObj) {
        if (!standingsObj || !standingsObj.data || !standingsObj.data.total) return { "League Table": [] };
        
        const groups = {};
        const data = standingsObj.data.total;
        
        // Check if data exists
        if (data.length === 0) return { "League Table": [] };

        data.forEach((row, index) => {
            // Index 10 is usually the Group Name in stats888 data
            let groupName = row[10] && typeof row[10] === 'string' && row[10].trim() !== "" 
                            ? row[10] 
                            : "League Table"; // Default key if no group exists

            if (!groups[groupName]) groups[groupName] = [];

            groups[groupName].push({
                rank: index + 1,
                teamId: row[0],
                team: standingsObj.team[row[0]] || row[0],
                played: safeParseInt(row[2]),
                win: safeParseInt(row[3]),
                draw: safeParseInt(row[4]),
                loss: safeParseInt(row[5]),
                goalsFor: safeParseInt(row[6]),
                goalsAgainst: safeParseInt(row[7]),
                goalDiff: safeParseInt(row[6]) - safeParseInt(row[7]),
                points: safeParseInt(row[8]),
                note: row[11] || ""
            });
        });

        return groups;
    }

    parseLeagueStats(standingsObj) {
        if (!standingsObj || !standingsObj.stats) return null;
        const s = standingsObj.stats;
        const getExt = (arr) => ({ team: arr ? arr[0] : "", value: arr ? safeParseInt(arr[1]) : 0 });

        return {
            matches: {
                total: safeParseInt(s.played ? s.played[0] : 0) + safeParseInt(s.unplayed ? s.unplayed[0] : 0),
                played: safeParseInt(s.played ? s.played[0] : 0),
                unplayed: safeParseInt(s.unplayed ? s.unplayed[0] : 0)
            },
            resultsDistribution: {
                homeWin: safeParseInt(s.homewin ? s.homewin[0] : 0),
                homeWinPct: parsePercent(s.homewin ? s.homewin[1] : 0),
                draw: safeParseInt(s.draw ? s.draw[0] : 0),
                drawPct: parsePercent(s.draw ? s.draw[1] : 0),
                awayWin: safeParseInt(s.awaywin ? s.awaywin[0] : 0),
                awayWinPct: parsePercent(s.awaywin ? s.awaywin[1] : 0)
            },
            goals: {
                totalGoals: safeParseInt(s.totalpoint ? s.totalpoint[0] : 0),
                avgGoalsPerMatch: safeParseFloat(s.totalpoint ? s.totalpoint[1] : 0),
                homeGoals: safeParseInt(s.homepoint ? s.homepoint[0] : 0),
                awayGoals: safeParseInt(s.awaypoint ? s.awaypoint[0] : 0),
                avgHomeGoals: safeParseFloat(s.homepoint ? s.homepoint[1] : 0),
                avgAwayGoals: safeParseFloat(s.awaypoint ? s.awaypoint[1] : 0)
            },
            attackDefense: {
                bestAttack: { team: getExt(s.bestattack).team, goals: getExt(s.bestattack).value },
                worstAttack: { team: getExt(s.worstattack).team, goals: getExt(s.worstattack).value },
                bestDefense: { team: getExt(s.bestdefense).team, conceded: getExt(s.bestdefense).value },
                worstDefense: { team: getExt(s.worstdefense).team, conceded: getExt(s.worstdefense).value }
            },
            homeAwayExtremes: {
                homeBestAttack: { team: getExt(s.besthomeattack).team, goals: getExt(s.besthomeattack).value },
                awayBestAttack: { team: getExt(s.bestawayattack).team, goals: getExt(s.bestawayattack).value },
                homeBestDefense: { team: getExt(s.besthomedefense).team, conceded: getExt(s.besthomedefense).value },
                awayBestDefense: { team: getExt(s.bestawaydefense).team, conceded: getExt(s.bestawaydefense).value }
            }
        };
    }

    parseOddsStats(oddsObj) {
        if (!oddsObj || !oddsObj.stats) return null;
        const s = oddsObj.stats;
        const d = oddsObj.data ? oddsObj.data.total : [];

        const rankingOverall = d.map((row, idx) => ({
            rank: idx + 1,
            team: oddsObj.team[row[0]] || row[0],
            matches: safeParseInt(row[1]),
            openOdds: safeParseInt(row[2]),
            giveHandicap: safeParseInt(row[3]),
            winHandicap: safeParseInt(row[4]),
            draw: safeParseInt(row[5]),
            lost: safeParseInt(row[6]),
            clearWin: safeParseInt(row[7]),
            winRate: parsePercent(row[8])
        }));

        return {
            summary: {
                homeWin: safeParseInt(s.homewin ? s.homewin[0] : 0),
                homeWinPct: parsePercent(s.homewin ? s.homewin[1] : 0),
                draw: safeParseInt(s.draw ? s.draw[0] : 0),
                drawPct: parsePercent(s.draw ? s.draw[1] : 0),
                awayWin: safeParseInt(s.awaywin ? s.awaywin[0] : 0),
                awayWinPct: parsePercent(s.awaywin ? s.awaywin[1] : 0)
            },
            suggestion: {
                suggestedTeam: s.maxwinteam ? s.maxwinteam[0] : "",
                suggestedRate: s.maxwinteam ? parsePercent(s.maxwinteam[1]) : "",
                avoidTeam: s.minwinteam ? s.minwinteam[0] : "",
                avoidRate: s.minwinteam ? parsePercent(s.minwinteam[1]) : ""
            },
            homeAwaySuggestion: {
                home: {
                    suggestedTeams: s.homemaxwinteam ? s.homemaxwinteam[0].split(',') : [],
                    rate: s.homemaxwinteam ? parsePercent(s.homemaxwinteam[1]) : "",
                    avoidTeam: s.homeminwinteam ? s.homeminwinteam[0] : "",
                    avoidRate: s.homeminwinteam ? parsePercent(s.homeminwinteam[1]) : ""
                },
                away: {
                    suggestedTeams: s.awaymaxwinteam ? s.awaymaxwinteam[0].split(',') : [],
                    rate: s.awaymaxwinteam ? parsePercent(s.awaymaxwinteam[1]) : "",
                    avoidTeam: s.awayminwinteam ? s.awayminwinteam[0] : "",
                    avoidRate: s.awayminwinteam ? parsePercent(s.awayminwinteam[1]) : ""
                }
            },
            drawBias: {
                teams: s.maxdrawteam ? s.maxdrawteam[0].split(',') : [],
                rate: s.maxdrawteam ? parsePercent(s.maxdrawteam[1]) : ""
            },
            ranking: {
                overall: rankingOverall,
                home: [], 
                away: []
            }
        };
    }

    parseH2H(gamehistory, homeId, awayId) {
        if (!gamehistory || !gamehistory.historymatch || !gamehistory.historymatch.id) {
            return { summary: {}, matches: [] };
        }

        const h = gamehistory.historymatch;
        const matches = h.id.map((id, i) => {
            const hTeamId = String(h.aid[i]);
            const aTeamId = String(h.bid[i]);
            const hScore = parseInt(h.liveA[i]) || 0;
            const aScore = parseInt(h.liveB[i]) || 0;
            const leagueName = gamehistory.match[h.mid[i]] ? gamehistory.match[h.mid[i]].n : "";

            let resultChar = "D";
            if (hTeamId === homeId) { 
                resultChar = hScore > aScore ? "W" : (hScore < aScore ? "L" : "D");
            } else { 
                resultChar = aScore > hScore ? "W" : (aScore < hScore ? "L" : "D");
            }

            return {
                id: String(id),
                date: h.date[i],
                league: leagueName,
                homeTeamId: hTeamId,
                homeTeam: gamehistory.team[hTeamId] || hTeamId,
                awayTeamId: aTeamId,
                awayTeam: gamehistory.team[aTeamId] || aTeamId,
                scoreHome: hScore,
                scoreAway: aScore,
                halfTime: h.bc[i] || "",
                result: resultChar, 
                neutral: h.ng[i] === 1,
                handicap: h.rq[i] || "",
                handicapResult: this.getHandicapResult(h.oworl[i]),
                redCards: {
                    home: h.redA[i],
                    away: h.redB[i],
                    total: h.redA[i] + h.redB[i]
                },
                totalGoals: hScore + aScore,
                over25: (hScore + aScore) > 2.5,
                btts: hScore > 0 && aScore > 0
            };
        });

        const summary = {
            played: matches.length,
            wins: matches.filter(m => m.result === "W").length,
            draws: matches.filter(m => m.result === "D").length,
            losses: matches.filter(m => m.result === "L").length,
            goalsFor: 0,
            goalsAgainst: 0,
            winRate: 0, drawRate: 0, lossRate: 0, avgGoals: 0, over25Rate: 0, bttsRate: 0
        };

        let gf = 0, ga = 0, o25 = 0, btts = 0;
        matches.forEach(m => {
            if (m.homeTeamId === homeId) {
                gf += m.scoreHome; ga += m.scoreAway;
            } else {
                gf += m.scoreAway; ga += m.scoreHome;
            }
            if (m.over25) o25++;
            if (m.btts) btts++;
        });

        const total = matches.length || 1;
        summary.goalsFor = gf; summary.goalsAgainst = ga;
        summary.winRate = Math.round((summary.wins / total) * 100);
        summary.drawRate = Math.round((summary.draws / total) * 100);
        summary.lossRate = Math.round((summary.losses / total) * 100);
        summary.avgGoals = parseFloat(((gf + ga) / total).toFixed(2));
        summary.over25Rate = Math.round((o25 / total) * 100);
        summary.bttsRate = Math.round((btts / total) * 100);

        return { summary, matches };
    }

    parseTeamData(teamId, teamName, sideKey, gameTeamHistory, gameTeamStats, gameTeamFixture) {
        const stats = gameTeamStats ? gameTeamStats[sideKey] : {};
        const historyObj = gameTeamHistory && gameTeamHistory[sideKey] ? gameTeamHistory[sideKey] : {};
        
        const allMatches = this.extractMatches(historyObj.all, teamId, teamName);
        const venueMatches = this.extractMatches(sideKey === "A" ? historyObj.home : historyObj.away, teamId, teamName);
        const fixtures = this.parseFixtures(gameTeamFixture, sideKey);

        return {
            id: teamId,
            name: teamName,
            allMatches,
            venueMatches,
            fixtures,
            allStats: this.calcDetailedStats(allMatches),
            venueStats: this.calcDetailedStats(venueMatches),
            advancedStats: {
                goalDistribution: {
                    total_0_1: safeParseInt(stats["t0-1"]),
                    total_2_3: safeParseInt(stats["t2-3"]),
                    total_4_6: safeParseInt(stats["t4-6"]),
                    total_7plus: safeParseInt(stats["t7+"])
                },
                oddEven: { odd: safeParseInt(stats.todd), even: safeParseInt(stats.tevent) },
                winMargins: { win2plus: safeParseInt(stats["t_w2+"]), win1: safeParseInt(stats.t_w1), loss1: safeParseInt(stats.t_l1), loss2plus: safeParseInt(stats["t_l2+"]) }
            }
        };
    }

    extractMatches(historyData, teamId, teamName) {
        if (!historyData || !historyData.history || !historyData.history.id) return [];
        const h = historyData.history;
        return h.id.map((id, i) => {
            const isHome = String(h.aid[i]) === String(teamId);
            const scoreHome = parseInt(h.liveA[i]);
            const scoreAway = parseInt(h.liveB[i]);
            const gf = isHome ? scoreHome : scoreAway;
            const ga = isHome ? scoreAway : scoreHome;
            let result = "D";
            if (gf > ga) result = "W";
            else if (gf < ga) result = "L";

            return {
                id: String(id),
                date: h.date[i],
                league: "COL D1", 
                venue: isHome ? "Home" : "Away",
                opponentId: isHome ? String(h.bid[i]) : String(h.aid[i]),
                scoreHome, scoreAway,
                goalsFor: gf, goalsAgainst: ga,
                halfTime: h.bc[i],
                result,
                points: result === "W" ? 3 : (result === "D" ? 1 : 0),
                neutral: h.ng[i] === 1,
                handicap: h.rq[i],
                handicapResult: this.getHandicapResult(h.oworl[i]),
                redCards: { home: h.redA[i], away: h.redB[i], total: h.redA[i] + h.redB[i] },
                totalGoals: scoreHome + scoreAway,
                over25: (scoreHome + scoreAway) > 2.5,
                btts: scoreHome > 0 && scoreAway > 0,
                cleanSheet: ga === 0,
                failedToScore: gf === 0
            };
        });
    }

    parseFixtures(fixtureObj, side) {
        if (!fixtureObj || !fixtureObj[side] || !fixtureObj[side].mid) return [];
        const f = fixtureObj[side];
        const matchMap = fixtureObj.match || {};
        const teamMap = fixtureObj.team || {};

        return f.mid.map((mid, i) => {
            const timestamp = parseFloat(f.time[i]);
            return {
                matchId: String(mid),
                date: new Date(timestamp).toLocaleDateString(),
                time: new Date(timestamp).toLocaleTimeString(),
                league: matchMap[mid]?.n || "",
                homeTeamId: String(f.aid[i]),
                homeTeam: teamMap[f.aid[i]] || String(f.aid[i]),
                awayTeamId: String(f.bid[i]),
                awayTeam: teamMap[f.bid[i]] || String(f.bid[i]),
                neutral: f.neutral[i] === 1
            };
        });
    }

    calcDetailedStats(matches) {
        if (!matches.length) return {};
        let wins = 0, draws = 0, losses = 0, gf = 0, ga = 0;
        let homeRec = { w:0, d:0, l:0 }, awayRec = { w:0, d:0, l:0 };
        
        matches.forEach(m => {
            if (m.result === "W") wins++;
            else if (m.result === "D") draws++;
            else losses++;
            gf += m.goalsFor; ga += m.goalsAgainst;
            
            if (m.venue === "Home") {
                if (m.result === "W") homeRec.w++; else if (m.result === "D") homeRec.d++; else homeRec.l++;
            } else {
                if (m.result === "W") awayRec.w++; else if (m.result === "D") awayRec.d++; else awayRec.l++;
            }
        });

        const total = matches.length;
        return {
            played: total,
            wins, draws, losses,
            goalsFor: gf, goalsAgainst: ga, goalDiff: gf - ga,
            points: wins * 3 + draws,
            ppg: parseFloat(((wins * 3 + draws) / total).toFixed(2)),
            winRate: Math.round((wins / total) * 100),
            drawRate: Math.round((draws / total) * 100),
            lossRate: Math.round((losses / total) * 100),
            avgScored: parseFloat((gf / total).toFixed(2)),
            avgConceded: parseFloat((ga / total).toFixed(2)),
            avgTotal: parseFloat(((gf + ga) / total).toFixed(2)),
            over25Rate: Math.round((matches.filter(m=>m.over25).length / total) * 100),
            bttsRate: Math.round((matches.filter(m=>m.btts).length / total) * 100),
            cleanSheetRate: Math.round((matches.filter(m=>m.cleanSheet).length / total) * 100),
            failedToScoreRate: Math.round((matches.filter(m=>m.failedToScore).length / total) * 100),
            homeRecord: homeRec,
            awayRecord: awayRec
        };
    }

    getHandicapResult(code) {
        const map = { 0: 'Win', 1: 'WinHalf', 2: 'Draw', 3: 'LoseHalf', 4: 'Lose' };
        return map[code] || null;
    }
}

// ============================================================
// WEBSOCKET HANDLER
// ============================================================

function scheduleDisconnect(ws) {
    if (disconnectTimer) clearTimeout(disconnectTimer);
    disconnectTimer = setTimeout(async () => {
        console.log(`\n⏱️ No new data for ${CONFIG.DISCONNECT_DELAY / 1000}s, finishing...`);
        await saveAndDisconnect(ws);
    }, CONFIG.DISCONNECT_DELAY);
}

async function handleWebSocketMessage(jsonData, ws) {
    const packetNum = jsonData.pn;
    const totalFrames = jsonData.tf;
    
    if (!jsonData.data?.[3]) return;

    dataReceivedCount++;
    console.log(`📦 Packet #${dataReceivedCount} (pn: ${packetNum}/${totalFrames})`);
    
    // Check Packet Limit
    if (dataReceivedCount >= CONFIG.MAX_PACKETS) {
        console.log(`\n🛑 Packet Limit (${CONFIG.MAX_PACKETS}) Reached. Finishing...`);
        await saveAndDisconnect(ws);
        return;
    }

    scheduleDisconnect(ws);

    const allLeagues = jsonData.data[3];
    let newMatchesCount = 0;

    for (const leagueGroup of allLeagues) {
        const leagueInfo = leagueGroup[0];
        const matchesList = leagueGroup[1];
        
        for (const matchData of matchesList) {
            const statsId = matchData[53];
            if (statsId && statsId != 0) {
                const parsed = parseWebSocketMatch(matchData, leagueInfo);
                processedMatches[parsed.matchId] = parsed;
                
                if (!uniqueLeagues.has(parsed.leagueId)) {
                    uniqueLeagues.set(parsed.leagueId, {
                        leagueId: parsed.leagueId,
                        leagueName: parsed.league.name,
                        matches: []
                    });
                }
                newMatchesCount++;
            }
        }
    }
    console.log(`✅ Total Live/Queued: ${Object.keys(processedMatches).length} matches`);
}

async function saveAndDisconnect(ws) {
    if (isFinished) return;
    isFinished = true;

    if (disconnectTimer) clearTimeout(disconnectTimer);
    if (ws) ws.close();

    const matchesList = Object.values(processedMatches);
    
    if (matchesList.length === 0) {
        console.log('❌ No matches found.');
        process.exit(0);
    }

    console.log(`\n🔍 Fetching detailed stats for ${matchesList.length} matches...`);

    const scraper = new EnhancedStatsScraper();
    const batches = _.chunk(matchesList, CONFIG.SCRAPE_CONCURRENCY);
    let done = 0;

    for (const batch of batches) {
        await Promise.all(batch.map(async (m) => {
            try {
                const fullStats = await scraper.scrapeMatch(m.statsId, m);
                if (fullStats) {
                    m.stats = fullStats;
                }
            } catch (e) {
                // console.error(`Error scraping ${m.matchId}:`, e.message);
            }
            done++;
            process.stdout.write(`\r Progress: ${done}/${matchesList.length}`);
        }));
    }

    console.log('\n\n✅ Grouping matches by league...');

    matchesList.forEach(match => {
        const lid = match.leagueId;
        if (uniqueLeagues.has(lid)) {
            uniqueLeagues.get(lid).matches.push(match);
        } else {
            // Safe fallback if league object missing
            uniqueLeagues.set(lid, {
                leagueId: lid,
                leagueName: match.league.name,
                matches: [match]
            });
        }
    });

    const output = {
        meta: {
            source: "stats888",
            schema: "stats888-exact-v1.1",
            generatedAt: new Date().toISOString()
        },
        leagues: Array.from(uniqueLeagues.values())
    };

    const BLOB_NAME = 'matches.json';

    console.log('🗑️ Deleting old matches.json from Vercel Blob...');
    try {
        await del(BLOB_NAME, {
            token: "vercel_blob_rw_aXqnfZv7ROAcvkxv_sBTxCZBJcI2x91LAaivUS74BwbhWdh"
        });
        console.log('✅ Old matches.json deleted');
    } catch (e) {
        console.log('ℹ️ No existing matches.json found (first upload)');
    }

    console.log('☁️ Uploading new matches.json to Vercel Blob...');
    try {
        await put(
            BLOB_NAME,
            JSON.stringify(output, null, 2),
            {
                access: 'public',
                contentType: 'application/json',
                token: "vercel_blob_rw_aXqnfZv7ROAcvkxv_sBTxCZBJcI2x91LAaivUS74BwbhWdh"
            }
        );
        console.log('✅ matches.json uploaded successfully');
    } catch (err) {
        console.error('❌ Upload failed:', err.message);
    }
    
    process.exit(0);
}

function connectToWebSocket() {
    console.log(`\n🔌 Connecting to ${CONFIG.WS_URL}...`);
    
    const ws = new WebSocket(CONFIG.WS_URL, {
        headers: { 
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'accept-language': 'en-US,en;q=0.9'
        }
    });

    ws.on('open', () => {
        console.log('✅ Connected\n');
        const subscriptionMessage = `11[{"token":"bk13kfdcrt3fx52v2jpppmxf","um":"","delay":"0","pn":"1","tf":"2","betable":true,"lang":"EN-US","LangCol":"","accType":"EU","CTOddsDiff":"-0.2","CTSpreadDiff":"-1","oddsDiff":"0","spreadDiff":"0","VIP2TrigOdds":"0","ot":"t","ov":"0","mt":1,"DBID":"1_1_3","ACT":"LOS","ispar":"0","FAV":"","SL":"","fh":false,"isToday":false,"tp":0,"wc":"0"}]`;
        ws.send(subscriptionMessage);
        console.log('📡 Subscribed to LIVE data\n');
    });

    ws.on('message', async (message) => {
        const str = message.toString();
        if (str.startsWith('H4sIAAAAAA')) {
            try {
                const buffer = Buffer.from(str, 'base64');
                const decoded = (await gunzipAsync(buffer)).toString('utf-8');
                const json = JSON.parse(decoded);
                if (json.dbtype === 'DB' && json.data) {
                    await handleWebSocketMessage(json, ws);
                }
            } catch (e) {}
        }
    });

    ws.on('error', (e) => console.error('Error:', e.message));
    ws.on('close', (code) => {
        if (disconnectTimer) clearTimeout(disconnectTimer);
        console.log(`Disconnected (code: ${code})`);
    });

    return ws;
}

// ============================================================
// MAIN EXECUTION
// ============================================================
console.log('╔════════════════════════════════════════════════════════════╗');
console.log('║     SPORTS BETTING ANALYZER v7.0 (GEMI)                    ║');
console.log('║     Format: Nested Matches, Asian Handicap, Full Stats     ║');
console.log('║     Limit: 5 Packets Max | Dynamic Standings Grouping      ║');
console.log('╚════════════════════════════════════════════════════════════╝');

const ws = connectToWebSocket();

// Failsafe timeout
setTimeout(() => {
    console.log('\n⏱️ Max timeout reached. Force saving...');
    saveAndDisconnect(ws);
}, CONFIG.MAX_TIMEOUT);

// Handle Ctrl+C
process.on('SIGINT', async () => {
    console.log('\n⚠️ Interrupted. Saving...');
    await saveAndDisconnect(ws);
});