
var TimeZoneUrl = {
"gb":"http://7m.cn/timezone/timezone_gb.htm",
"big":"http://7m.cn/timezone/timezone_big.htm",
"en":"http://7m.cn/timezone/timezone_en.htm",
"vn":"http://7m.cn/timezone/timezone_vn.htm",
"th":"http://7m.cn/timezone/timezone_th.htm",
"kr":"http://7m.cn/timezone/timezone_kr.htm",
"ms":"http://7m.cn/timezone/timezone_ms.htm",
"jp":"http://7m.cn/timezone/timezone_jp.htm",
"id":"http://7m.cn/timezone/timezone_id.htm"
};

var timeZoneCallBack = null;
function setTimeZone(lang,page,callback){
 
    if(TimeZoneUrl[lang]==null) return;
    timeZoneCallBack = callback;
	var url =  TimeZoneUrl[lang] + "?url=" + encodeURI("http://" + window.location.host + "/" + page) + "&f=" + new Date().valueOf(); 
    var div = document.getElementById("Time_Zone_List");
	if(div==null){
        div = document.createElement("div");
		div.id = "Time_Zone_List";
		div.className = "select_d1";
        div.style.zIndex = 999;
        div.style.position = "absolute";
        document.body.appendChild(div);
		div.innerHTML =  "<iframe name='tf_" + new Date().valueOf() +"' src='" +  url+"' width='660' height='480' scrolling='no' onload='setTimeZoneCallBack(this)' frameborder='0'></iframe>";
	}else{
		div.getElementsByTagName("iframe")[0].src = url;
	}
	with(div.style){
		left = (window.screen.width-660)/2+"px";
		top =  (window.screen.height-480)/2+"px";
		display = "";
	}
}


function getParam(locationObj,Variable)
{
	var query = locationObj.search;
	if (query != "")
	{
		query = query.split("?")[1];
		query = query.split("&");
		for (var i=0;i<query.length;i++)
		{
			var querycoll = query[i].split("=");
			if (querycoll.length == 2)
			{
				if (querycoll[0].toUpperCase() == Variable.toUpperCase())
				{
					return querycoll[1];
					break;
				}
			}
		}
	}
	return "";
}

function setTimeZoneCallBack(frame){
	
    try{
		var isSet = false;
        if(typeof(frame.contentWindow.name)!="undefined"  &&  timeZoneCallBack!=null) {
			if(frame.contentWindow.name!="" && frame.contentWindow.name.indexOf("TZ")!=-1 ){
				tz_hour_diff1=tz_mintue_diff1=tz_hour_diff2=tz_mintue_diff2="";
				if(typeof(timeZoneData)!= "undefined") eval("timeZoneData=" + frame.contentWindow.name);
				timeZoneCallBack(frame.contentWindow.name);
				isSet = true;
			}
			
			if(location.host == frame.contentWindow.location.host){
				if(isSet== false){
					var DST = getParam( frame.contentWindow.location,"DST")	;
					var TZ = getParam( frame.contentWindow.location,"TZ")	;
					var DIFF = getParam( frame.contentWindow.location,"DIFF")	;
					
					if(DST!="" && TZ!=""){
						tz_hour_diff1=tz_mintue_diff1=tz_hour_diff2=tz_mintue_diff2="";
						var tzStr =  "{'DST':'" + DST +"','TZ':'" + TZ +"','DIFF':'" + DIFF +"'}";
						if(typeof(timeZoneData)!= "undefined") eval("timeZoneData=" + tzStr);
							timeZoneCallBack(tzStr);
					}
				}
				
				document.getElementById("Time_Zone_List").style.display ="none";
			}
		}
    }catch(e){}

}

function clientTimeZone() {
	 var munites = new Date().getTimezoneOffset();
	 var hour = parseInt((munites / 60),10);
	 var munite = munites % 60;
	 var prefix = "-";
	 if (hour < 0 || munite < 0){
		 prefix = "+";
		 hour = -hour;
		 if (munite < 0) munite = -munite;
	 }
	 hour = hour + "";
	 munite = munite + "";
	 if (hour.length == 1) hour = "0" + hour;
	 if (munite.length == 1)  munite = "0" + munite;
	 return prefix + hour + munite;
}


var tz_hour_diff1="",tz_mintue_diff1="";
function getDateByValue(value){
	if(typeof(timeZoneData) == "undefined"|| timeZoneData["DIFF"] == 0 || timeZoneData["TZ"]=='AUTO' ){
   		return new Date(value);     
    }
	if(tz_hour_diff1==""){
		var tz_tmp = Number(timeZoneData["DIFF"]);
		tz_hour_diff1 = parseInt(tz_tmp/100);
		tz_mintue_diff1 =Math.abs(tz_tmp) % 100
		if(tz_tmp<0 ){
			tz_mintue_diff1 = 0 -tz_mintue_diff1
		}
		if(timeZoneData["DST"]=="1") tz_hour_diff1 = tz_hour_diff1 +1
	}
	var date = new Date(value);
	date.setHours(date.getHours() + tz_hour_diff1 );
	date.setMinutes(date.getMinutes() + tz_mintue_diff1);
	return date ;
}

var tz_hour_diff2="",tz_mintue_diff2="";
function getDateByArray(dateStr){
	var date_sl = dateStr.split(",");
	if(tz_hour_diff2 == ""){
		var tz = typeof(timeZoneData) != "undefined" &&timeZoneData["TZ"]!='AUTO' ?timeZoneData["TZ"] :clientTimeZone();
		if(tz == "+0800"){
			tz_hour_diff2 =  tz_mintue_diff2 = 0;
		}else{
			
			var TZ_Hour = parseFloat(tz.substring(0, 3));
			var TZ_Minute = parseFloat(tz.substring(3, 5));
			tz_mintue_diff2 = TZ_Minute;
			if (TZ_Hour < 0){
				tz_hour_diff2 = 0 - (8 - TZ_Hour);
				tz_mintue_diff2 = 0 - tz_mintue_diff2;
			}else{	
				tz_hour_diff2 = TZ_Hour - 8;
			}
		}
			if (typeof(timeZoneData) != "undefined" && timeZoneData["DST"]=="1"  )tz_hour_diff2 ++;	//Daylight Saving Time夏令时
	}
	return  new Date(Number(date_sl[0]), Number(date_sl[1]) - 1, Number(date_sl[2]), Number(date_sl[3])+tz_hour_diff2, Number(date_sl[4])+tz_mintue_diff2, Number(date_sl[5]), 0);
}
