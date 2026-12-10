DEMO PROJECT (fictional, for demonstration only)

A MOBILE APP FOR TRACKING FLOOD ALERTS IN KUMASI

A project submitted to the Department of Information Systems in partial fulfilment of the requirements for the award of a Bachelor of Science degree. This is a fictional demonstration project created for Brainiac Viva. The names, data and results are invented.

ABSTRACT

Flooding during the rainy season displaces residents of low-lying Kumasi suburbs such as Aboabo, Atonsu and Sepe Dote almost every year. Residents report that warnings, when they come at all, arrive through radio announcements after water levels have already risen. This project designed and built FloodWatch Kumasi, an Android mobile application that combines daily rainfall forecasts with reports submitted by community members to send early flood alerts by push notification and SMS. Requirements were gathered through semi-structured interviews with 12 residents and 2 assembly members. The application was built with Flutter and Firebase and evaluated with 30 residents of Aboabo and Atonsu over four weeks of the 2026 rainy season. Of the 30 participants, 24 rated the alerts as timely and 27 said they would recommend the app. The SMS fallback reached participants who used feature phones. However, participants trusted community reports less than forecast-based alerts, and two false alerts were recorded. The project recommends partnership with the Ghana Meteorological Agency and the National Disaster Management Organisation (NADMO) for verified data.

CHAPTER ONE
INTRODUCTION

1.1 Background of the Study
[Page 1]
Kumasi, the capital of the Ashanti Region, has grown rapidly over the past two decades. Much of this growth has happened along the Subin, Aboabo and Wiwi rivers, where drainage channels are frequently blocked by solid waste. Heavy rainfall between April and October regularly causes flash floods that damage homes, destroy goods in markets and occasionally cost lives. NADMO coordinates disaster response, but early warning at the neighbourhood level remains weak.

Mobile phone penetration in Ghana is high, and most residents of the study area own at least a basic phone. This creates an opportunity to deliver early warnings directly to residents.

1.2 Statement of the Problem
[Page 2]
Residents of flood-prone Kumasi suburbs receive late warnings or none at all before floods. Existing warnings are broadcast on radio and television for the whole region and are not specific to a neighbourhood. As a result, residents have little time to move belongings or children to safety.

1.3 Objectives of the Study
The general objective is to design and build a mobile application that delivers early, neighbourhood-level flood alerts to residents of Kumasi.
The specific objectives are:
1. To identify the information needs of residents in flood-prone communities.
2. To design and implement a mobile application that combines rainfall forecasts with community reports to generate flood alerts.
3. To evaluate the timeliness and usefulness of the alerts with residents.

1.4 Research Questions
1. What flood information do residents need, and through which channels?
2. How can rainfall forecasts and community reports be combined to generate alerts?
3. How timely and useful do residents find the alerts?

1.5 Significance of the Study
The study gives residents more time to protect lives and property. It also gives NADMO and the Kumasi Metropolitan Assembly a low-cost tool for community engagement.

1.6 Scope of the Study
The study covers Aboabo and Atonsu. It does not predict floods with hydrological models; it uses a rainfall threshold combined with community reports.

CHAPTER TWO
LITERATURE REVIEW

2.1 Flooding in Urban Ghana
[Page 6]
Studies of Accra and Kumasi link urban flooding to unplanned development, blocked drains and increasing rainfall intensity. Early warning systems are widely recommended, but most studies focus on national-level forecasting rather than neighbourhood alerts.

2.2 Mobile Early Warning Systems
Early warning systems that use SMS have been piloted in several African countries. Reviews of these pilots report that local trust and timeliness determine whether residents act on alerts.

2.3 Crowdsourced Reporting
Crowdsourced platforms let residents report hazards in real time. The main weakness reported in the literature is false or exaggerated reports, which reduce trust.

2.4 Research Gap
Few studies in Ghana combine forecast data with community reports in a single mobile application evaluated with residents. This project addresses that gap.

CHAPTER THREE
METHODOLOGY

3.1 Research Approach
[Page 14]
The study used a design science research approach: identify the problem, define objectives, design and develop the artefact, demonstrate it, and evaluate it.

3.2 Requirements Gathering
Semi-structured interviews were held with 12 residents and 2 assembly members, selected by convenience sampling at community meetings. Interviews were recorded with consent and summarised into requirements.

3.3 System Design
The application uses a client and cloud architecture. The Flutter mobile client lets residents register their neighbourhood, view alerts and submit reports with a photo. Firebase Authentication handles phone-number login, Cloud Firestore stores reports and alerts, and Cloud Functions run the alert logic. Rainfall forecasts are fetched daily from a public weather API.

Alert logic: an alert is raised for a neighbourhood when the forecast rainfall exceeds 40 mm in 24 hours, or when three or more community reports are submitted for the same neighbourhood within 30 minutes. The 40 mm threshold was chosen after discussion with the assembly members.

Alerts are sent by Firebase Cloud Messaging push notification. For users who register a feature phone number, an SMS is sent through a bulk SMS gateway.

3.4 Evaluation Design
Thirty residents (18 in Aboabo, 12 in Atonsu) were recruited through the assembly members and used the application for four weeks in May and June 2026. At the end, participants completed a questionnaire with five-point Likert items on timeliness, clarity, trust and willingness to recommend. Results were analysed with descriptive statistics (frequencies and percentages).

3.5 Ethical Considerations
Participation was voluntary and participants gave verbal consent. Phone numbers were stored in Firebase and are not shared.

CHAPTER FOUR
RESULTS AND DISCUSSION

4.1 Implemented System
[Page 24]
The implemented application has five screens: registration, neighbourhood selection, alerts feed, report flood, and settings. Community reports include a photo, location and a short description. An admin web page lets the assembly member mark reports as verified.

4.2 Testing
Unit tests were written for the alert logic. The application was tested on three Android phones. Load testing was not performed.

4.3 Evaluation Results
[Page 27]
During the four weeks, 9 alerts were sent: 6 forecast-based and 3 from community reports. Two of the community-report alerts were false alerts; in both cases there was heavy rain but no flooding in the reported street.
Timeliness: 24 of 30 participants (80%) agreed or strongly agreed that alerts were timely. Push notifications arrived within two minutes of the alert being raised.
Clarity: 26 of 30 (87%) found the alert messages clear.
Trust: 21 of 30 (70%) trusted forecast-based alerts, but only 13 of 30 (43%) trusted alerts triggered by community reports.
Recommendation: 27 of 30 (90%) would recommend the app.
SMS: all 7 participants using feature phones received SMS alerts.

4.4 Discussion
The results suggest that neighbourhood-level alerts are welcome and timely. Lower trust in community reports agrees with the literature on crowdsourcing. The two false alerts show that the three-report rule can be triggered by heavy rain alone.

CHAPTER FIVE
SUMMARY, CONCLUSIONS AND RECOMMENDATIONS

5.1 Summary
[Page 31]
The project built FloodWatch Kumasi and evaluated it with 30 residents. Alerts were mostly timely and clear.

5.2 Conclusions
A mobile application combining forecasts with community reports can deliver timely, neighbourhood-level flood alerts in Kumasi.

5.3 Limitations
The evaluation lasted four weeks and covered two suburbs. The 40 mm threshold was not validated against historical flood records. Participants were recruited through assembly members, which may have biased responses.

5.4 Recommendations
1. Partner with the Ghana Meteorological Agency for verified local rainfall data.
2. Integrate with NADMO so verified alerts reach responders.
3. Require verification of community reports by trusted reporters before alerts are sent.
4. Validate the rainfall threshold with historical flood data.

REFERENCES
(References omitted in this demonstration document.)
