var LANGUAGE_INDEX = 2;
var LANGUAGE_STR = "en";
var MATCHES_LINK = "zlk_en";
var DETAILS_LINK = "ShowDetails_en";
var TEAM_LINK = "Team_en";
var PK_LINK = "ShowPk_en";
var RPK_LINK = "ShowRPk_en";
var CPK_LINK = "ShowCPk_en";
var PLAYER_LINK = "Player_en";
var COUNTRY_LINK = "Country_en";
var ANALYSE_LINK = "ShowAnalyse_en";
var STADIUM_LINK = "Stadium_en";
var REFEREE_LINK = "Referee_en";
var T_HISTORY_ODDSAWAY_LINK = "t_History_OddsAway_en";
var H_HISTORY_ODDSAWAY_LINK = "h_History_OddsAway_en";
var A_HISTORY_ODDSAWAY_LINK = "a_History_OddsAway_en";
var OVER_STR = '<img alt=O src=../img/icon/O.gif>';   //"<font color=red>O</font>";
var UNDER_STR = '<img alt=U src=../img/icon/U.gif>';  //"<font color=green>U</font>";
var RQ_ARR = ["0", "0/0.5", "0.5", "0.5/1", "1", "1/1.5", "1.5", "1.5/2", "2", "2/2.5", "2.5", "2.5/3", "3", "3/3.5", "3.5", "3.5/4", "4", "4/4.5", "4.5", "4.5/5", "5", "5/5.5", "5.5", "5.5/6", "6", "6/6.5", "6.5", "6.5/7", "7", "7/7.5", "7.5", "7.5/8", "8", "8/8.5", "8.5", "8.5/9", "9", "9/9.5", "9.5", "9.5/10", "10", "10/10.5", "10.5", "10.5/11", "11", "11/11.5", "11.5", "11.5/12", "12", "12/12.5", "12.5", "12.5/13", "13", "13/13.5", "13.5", "13.5/14", "14", "14/14.5", "14.5", "14.5/15", "15", "15/15.5", "15.5", "15.5/16", "16", "16/16.5", "16.5", "16.5/17", "17", "17/17.5", "17.5", "17.5/18", "18", "18/18.5", "18.5", "18.5/19", "19", "19/19.5", "19.5", "19.5/20", "20"];
var OU_ARR = ["0", "0/0.5", "0.5", "0.5/1", "1", "1/1.5", "1.5", "1.5/2", "2", "2/2.5", "2.5", "2.5/3", "3", "3/3.5", "3.5", "3.5/4", "4", "4/4.5", "4.5", "4.5/5", "5", "5/5.5", "5.5", "5.5/6", "6", "6/6.5", "6.5", "6.5/7", "7", "7/7.5", "7.5", "7.5/8", "8", "8/8.5", "8.5", "8.5/9", "9", "9/9.5", "9.5", "9.5/10", "10", "10/10.5", "10.5", "10.5/11", "11", "11/11.5", "11.5", "11.5/12", "12", "12/12.5", "12.5", "12.5/13", "13", "13/13.5", "13.5", "13.5/14", "14", "14/14.5", "14.5", "14.5/15", "15", "15/15.5", "15.5", "15.5/16", "16", "16/16.5", "16.5", "16.5/17", "17", "17/17.5", "17.5", "17.5/18", "18", "18/18.5", "18.5", "18.5/19", "19", "19/19.5", "19.5", "19.5/20", "20"];
var STATE_ARR = ["", "1st", "HT", "2nd", "FT", "Pause", "Cancel", "Extra", "Extra", "Extra", "120 Minutes", "Pen", "Finished", "Postponed", "Cut", "Undecided", "Gold", ""];
var RESUME_ARR = ["90 minute", "120 minute", "PENALTY KICK", "100 minute", "end of a show", "Total scores", "Double bouts", "Score during play-off", "Live"];
var WORL_ARR = ["<font color=red>Win</font>", "<font color=red>Win1/2</font>", "<font color=blue>Draw</font>", "<font color=green>Loss</font>", "<font color=green>Loss1/2</font>"];
var VORD_ARR = ['<img alt=W src=../img/icon/W.gif>', '<img alt=D src=../img/icon/D.gif>', '<img alt=L src=../img/icon/L.gif>'];  //["<font color=red>W</font>", "<font color=blue>D</font>", "<font color=green>L</font>"];
var TEAM_HIS_COLOR_ARR = ["red", "blue", "green"];
var EVEN_STR = '<img alt=E src=../img/icon/E.gif>'; //"<font color=red>E</font>";
var ODD_STR = '<img alt=O src=../img/icon/O.gif>';  //"<font color=green>O</font>";
var BASE_HANDICAP = "Early Reference: ";
var HOME_HANDICAP_STR = "-?";
var AWAY_HANDICAP_STR = "+?";
var DETAILS_STR = "Details";
var GROUP_STR = "Group ?";
var NOTE_STR = "Note";
var NEUTRAL_STR = "N";
var HOME_STR = "H";
var AWAY_STR = "A";
var LIVE_STAT_STR = ["Kick-off", "First Corner Kick", "First Yellow Card", "Shots", "Shots on Goal", "Fouls", "Corner Kicks", 
	"Corner Kicks(Extra time)", "Free Kicks", "Offsides", "Own Goals", "Yellow Cards", "Yellow Cards(Extra time)", "Red Cards", "Ball Possession", "Headers", 
	"Saves", "Goalkeeper off his line", "Balls lost", "Successful tackles", "Interceptions", "Long balls", "Short passes", "Assists", "Successful crosses", 
	"First Substitution", "Last Substitution", "First Offside", "Last Offside", "Substitutions", "Last Corner Kick", "Last Yellow Card", "Substitutions(Extra time)", "Offsides(Extra time)", "Red Cards(Extra time)", 
	"First out-of-bound", "Last out-of-bound", "First  free kick", "Last  free kick", "First goal kick", "Last goal kick"];
var SWAP_STR = "for";
var HISTORY_ODDS_HEADER = ["Matches", "Open Odds", "Gives handicap", "Win", "Draw", "Lost", "Clear Win", "Win Odds", "Odds", "Odds Of Last 8 Matches<span>Lastest one on the right</span>"];
var STANDING_HEADER = ["Rank", "Team", "Matches", "Win", "Draw", "Loss", "GF", "GA", "Pts", "Note"];
var ESTABLISH_DATA_STR = "Established Date: ";
var COUNTRY_STR = "Area: ";
var CITY_STR = "City: ";
var STADIUM_STR = "Stadium: ";
var CAPACITY_STR = "Capacity: ";
var ADDRESS_STR = "Address: ";
var WEBSITE_STR = "Website: ";
var EMAIL_STR = "Email: ";
var MAINSHIRT_STR = "Home";
var AWAYSHIRT_STR = "Away";
var PLAYER_AGE_STR = "Players' age: ";
var AVERAGE_STR = "(Average)";
var LINEUP_ARR = ["FW", "MF", "DF", "GK", "", "", "", "", "", "Other"];
var CHART_TITLE_STR = 'the past ?1 marches in statistic the rate of win/draw/loss is ?2%/?3%/?4%';
var BIRTHDAY_STR = "Birthday: ";
var PERSONAL_HONOURS_STR = "Personal Honours: ";
var IN_CLUB_STR = "Club: ";
var PREVIOUS_CLUB_STR = "Previous Club: ";
var ONCE_CLUB_STR = "Once Club(s): ";
var JOIN_DATA_STR = "Join Date: ";
var PROFILE_STR = "Profile: ";
var LINEUP_STR = "Lineup ?";
var FORMATION_STR = "? Formation";
var TOTAL_STR = "Total";
var PLAYER_DATA_TITLE = ["Nationality:", "Birthday:", "Biorhythm Today:", "Height:", "Weight:", "Club:", "Position:", "Join Date:", "Transfer Fee:", "Former Club(s):", "Once Club(s):", "Club Shirt NO.:"];
var WEATHER_ARR = ["", "Sunny", "Scattered Cloudy", "Mostly Cloudy", "Overcast", "Light Rain", "Moderate Rain-->Heavy Rain", "Thundershowers", "Thunderstorms", "Light Snow", "Pour", "Fine", "Partly Cloudy", "Scattered Cloudy", "Mostly Cloudy", "Sleet", "", "", "Partly Cloudy", "Light Thunderstorms", "Light Showers", "Mist", "Freezing Fog", "Occasional Light Rain", "Moderate Rain", "Light Snow Showers", "Light Rain", "Snow Showers", "Windy and Dusty", "Low Blowing Snow", "Heavy Snow Showers", "Moderate Snow"];

var Match_Menu_Arr = ["Standings", "Odds Stat.", "1st/2nd HT Scores", "Total Over/Under", "HT/FT Stat.", "Total Goals & Odd/Even", "Team Total Scores", "Frequent Results", "Offence/Defence Stats.", "Top Goalscorers", "Goal Spread", "Goal/Lost First", "Spread of CorrectScore"];
var Match_Title_Arr = ["Standings", "Odds Stat.", "More goal in 1st half/2nd half", "Total goals of over/under", "Half time/full time stat.", "Total even-odd and goals", "Total goals by team", "The Frequent results", "Offence and defence stat.", "Top Goalscorers", "Goal Spread stat.", "Goal/Lost First stat.", "CorrectScore spread stat."];
var Match_Table_Head_Arr = ["Run", "Date", "Team", "", "Team", "Analysis", "Month", "Stadium"];
var str_AnlyseStat="$s0 <strong>$s1</strong> matche(s) in total: <strong style='color: #F00;'>$s2</strong> win(s) <strong style='color: #00F;'>$s3</strong> draw(s) <strong style='color: #008000;'>$s4</strong> defeat(s), Win Rateï¼š<strong style='color: #F00;'>$s5</strong>, Win Oddsï¼š<strong style='color: #F00;'>$s6</strong>, Over Rate(>2.5)ï¼š<strong style='color: #F00;'>$s7</strong>, Odd Rateï¼š<strong style='color: #F00;'>$s8</strong>";
var ALL_STR = "All";
var Frequent_Results_Head_Arr = ["Rank", "Result", "No", "Percentage"];
var HF_Stat_Head_Arr = ["Team", "HT", "FT", "W", "D", "L"];
var Team_Goals_Head_Arr = ["Team", "Zero", "One", "Two", "Three", "Four", "Five or above"];
var OverUnder_Head_Arr = ["Team", "Matches", "2 or less", "3 or more"];
var OddEven_Head_Arr = ["Team", "Goal totals", "Odd/Even", "0-1", "2-3", "4-6", "7 or more", "Odd", "Even"];
var GetMiss_Head_Arr = ["Offence", "Defence", "Team", "Matches", "Goals", "Miss"];
var HSScores_Head_Arr = ["Team", "Total", "Home", "Away", "First half", "First half/second half", "Second half", "more scores", "scores equal"];
var Shooter_Head_Arr = ["Rank", "Player", "Team", "Goals(pen)"];
var GoalTime_Head_Arr = ["Team", "Time Quantum"];
var FirstGetMiss_Head_Arr = ["Team", "First Goal Stat.", "First Lost Stat.", "Total", "Home", "Away"];
var CorrectScore_Head_Arr = ["Team", "Other"];

var PROBABILITY_ARR = ["Home Probability", "Away Probability", "Total Probability"];
/*var REPLEVY_STR = '<span class="tct1">{1}</span> games lagged at HT, took over <span class="tct1">{2}</span> out of <span class="tct1">{0}</span> games. Rate <span class="tct1">{3}</span>.';*/
var REPLEVY_STR = '<span class="tct1">{0}</span> games,<span class="tct1">{1}</span> lagged at HT,in which <span class="tct1">{2}</span> took over.(Rate <span class="tct1">{3}</span>)';

var NO_DATA_STR = 'no data temporarily';
var ODDS_STR_ARR = ["H", "N", "O", "Draw"];
var SORTSTR = "click to show the order";
var NO_AVAILABLE_STR = "Lineups not yet available";
//var JFWJ_STAT_STR = 'Totally, <strong>?1</strong> games, <strong>?2</strong>: <strong style="color: #F00;">?3</strong> win(s)(<strong style="color: #F00;">p3%</strong>), <strong style="color: #00F;">?4</strong> draw(s)(<strong style="color: #00F;">p4%</strong>), <strong style="color: #008000;">?5</strong> loss(es)(<strong style="color: #008000;">p5%</strong>).';
var JFWJ_STAT_STR = '<strong>?2</strong> <strong>?1</strong> match(es) in total: <strong style="color: #F00;">?3</strong> win(s)(<strong style="color: #F00;">p3%</strong>), <strong style="color: #00F;">?4</strong> draw(s)(<strong style="color: #00F;">p4%</strong>), <strong style="color: #008000;">?5</strong> defeat(es)(<strong style="color: #008000;">p5%</strong>).';
var JFWJ_PK_STAT_STR = 'Totally, <strong>?1</strong> games open, <strong>?2</strong>: <strong style="color: #F00;">?3</strong> win(s)(<strong style="color: #F00;">p3%</strong>), <strong style="color: #00F;">?4</strong> draw(s)(<strong style="color: #00F;">p4%</strong>), <strong style="color: #008000;">?5</strong> loss(es)(<strong style="color: #008000;">p5%</strong>).';
var JFWJ_OUEO_STR = 'Totally, <strong style="color: #F00;">?1</strong> game(s) over, <strong style="color: #008000;">?2</strong> game(s) under, <strong style="color: #F00;">?3</strong> game(s) Even, <strong style="color: #008000;">?4</strong style="color: #008000;"> game(s) Odd, <strong style="color: #F00;">?5</strong> game(s) half-game over, <strong style="color: #008000;">?6</strong> game(s) half-game under';
var FIRSTPLAYERSAVG_STR = 'The average age of the first players: ';
var STANDINGS_TYPE = ["Whole", "First", "Second", "Spring", "Autumn", "Spring 2", "Autumn 2", "Winter"];
var fulldateFormat = "dd/MM/yyyy HH:mm:ss";


function HideMatchs(Match_bh){
	var HideMatch = ",623,624,625,626,627,628,629,630,631,632,633,634,635,636,637,";
	return (HideMatch.indexOf("," + Match_bh + ",") != -1);
}