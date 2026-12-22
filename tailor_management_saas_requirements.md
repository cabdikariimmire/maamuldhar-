# Tailor Management SaaS

## Dukumeentiga Shuruudaha iyo Sharaxaadda Nidaamka

**Nooca dukumeentiga:** 1.1\
**Taariikh:** 12 November 2026\
**Nooca nidaamka:** Multi-Tenant Tailor Shop Management System (SaaS) — MERN Stack

------------------------------------------------------------------------

## 1. Hordhac

Nidaamkan waa software lagu maamulo dukaamada harqaanka (tailor shops).
Ujeeddadiisu waa in shaqada dukaanka laga dhigo mid digital ah, lana
yareeyo ku tiirsanaanta buugaagta gacanta lagu qoro, gaar ahaan
diiwaangelinta macaamiisha, cabbirrada, maradaha, dalabaadka,
shaqaalaha, carbuunka iyo lacagaha.

Nidaamku wuxuu noqonayaa **Multi-Tenant SaaS**: hal application ayaa
isticmaali kara dukaamo harqaan oo badan. Dukaan kasta wuxuu yeelanayaa
xogtiisa iyo shaqaalihiisa u gaarka ah, mana arki karo xogta dukaamada
kale.

## 2. Dhibaatada hadda jirta

Habka dhaqanka ah ee dukaamada harqaanka qaarkood waa:

1.  Macmiilka ayaa yimaada dukaanka.
2.  Shaqaalaha ayaa ka qaada cabbirka jirka.
3.  Macmiilku wuxuu doortaa maro ka mid ah maradaha dukaanka yaalla.
4.  Jab yar oo marada ah ayaa laga gooyaa, kadibna waxaa lagu dhejiyaa
    buugga macmiilka si mustaqbalka loo xasuusto maradii uu doortay.
5.  Cabbirrada iyo xogta dalabka waxaa lagu qoraa buug.
6.  Lacagta qayb ahaan (carbuun) ayaa laga qaadaa, inta hartayna marka
    dharka la dhammeeyo ayaa la bixiyaa.

Habkani wuxuu keeni karaa in xog lunto, marada si khaldan loo aqoonsado,
kaydka maradu aanu sax ahayn, ama lacagaha iyo dalabaadka ay adkaato in
lala socdo.

Nidaamku wuxuu xogtan ku kaydinayaa digital ahaan. Maradaha dukaanka
yaalla hal mar ayaa la diiwaangelinayaa magac iyo sawir, kadibna
macmiilka waxaa laga dooranayaa liiska maradahaas; looma baahna in mar
kasta dib loo diiwaangeliyo.

## 3. Yoolalka nidaamka

-   In macaamiisha iyo cabbirkooda si habaysan loo kaydiyo.
-   In maradaha dukaanka yaalla lagu diiwaangeliyo magac, sawir iyo
    xogta qiimaha.
-   In tirada mitirrada marada si sax ah loo maamulo.
-   In mitirrada la isticmaalay laga jaro kaydka marka jarista la
    xaqiijiyo.
-   In dalab kasta lagu xiro macmiil, cabbir, maro iyo shaqaale harqaan.
-   In carbuunka, lacagaha kale iyo lacagta hartay si sax ah loo
    xisaabiyo.
-   In milkiilaha dukaanku arko dakhliga, kharashka iyo faa'iidada.
-   In dukaamo badan ay isticmaalaan hal platform iyada oo xogtooda la
    kala ilaaliyo.
-   In Super Admin-ku maamulo dukaamada iyo subscriptions-kooda.

## 4. Qaabka Multi-Tenant SaaS

### 4.1 Super Admin

Super Admin-ku waa maamulka guud ee platform-ka. Isaga oo keliya ayaa
diiwaangelinaya dukaamada cusub.

Awoodaha Super Admin: - Diiwaangelinta tailor shops cusub. - Abuurista
tenant/shop account. - Gelinta xogta dukaanka iyo milkiilaha. - Dejinta
subscription plan-ka. - Dejinta taariikhda bilowga iyo dhammaadka
subscription-ka. - La socodka xaaladda subscription-ka. -
Cusboonaysiinta (renewal), hakinta (suspension) iyo dib-u-furista
account-ka. - Maamulka tenants-ka oo dhan. - Aragti guud oo ku saabsan
subscriptions iyo lacagaha platform-ka.

**Go'aan la xaqiijiyey:** Dukaanku iskii iskuma diiwaangelin karo
platform-ka. Super Admin oo keliya ayaa abuuraya tenant cusub.

### 4.2 Tenant / Tailor Shop & Multi-Branch

Tenant kasta waa dukaan harqaan oo gaar ah, wuxuuna yeelan karaa **dhowr laamood (branches)**. Dukaan kastaa wuxuu leeyahay: - Magaca iyo xogta dukaanka. - Milkiile (Shop Owner). - Laamo (Branches) hal ama ka badan. - Shaqaale iyo accounts u gaar ah (oo laan gaar ah ama dhammaan laamaha loo xilsaari karo). - Macaamiil u gaar ah (oo laamaha dukaanka wadaagi karaan). - Cabbirro u gaar ah. - Marado iyo kayd laan kasta u gaar ah. - Dalabaad, lacag-bixinno iyo kharashyo laan kasta u gaar ah. - Warbixinno laan ahaan iyo dukaan ahaan guud.

**Go'aan la xaqiijiyey:** Hal dukaan (tenant) wuxuu yeelan karaa dhowr laamood (branches). Shop Owner-ku wuxuu arkaa dhammaan laamaha dukaankiisa, halka shaqaalaha laanta loo xilsaaray ay arkaan xogta laantooda.

**Xeer muhiim ah:** Tenant A ma arki karo, ma beddeli karo, mana tirtiri
karo xogta Tenant B. Kala-soocidda xogta waa in lagu dhaqan-geliyaa
backend-ka iyo database-ka, ma aha oo keliya in frontend-ka xogta laga
qariyo.

### 4.3 Diiwaangelinta dukaan cusub

Marka Super Admin abuuro dukaan, xogta aasaasiga ah ee la gelinayo waxaa
ka mid noqon karta: - Magaca dukaanka. - Magaca milkiilaha. - Telefoonka
milkiilaha. - Username ama email-ka gelitaanka. - Password bilow ah ama
hab ammaan ah oo password loo dejiyo. - Subscription plan. - Taariikhda
bilowga. - Taariikhda dhammaadka. - Xaaladda account-ka.

Milkiilaha dukaanka ayaa kadib samaysan kara accounts-ka shaqaalihiisa.

## 5. Users, Roles iyo Permissions

Account shaqsi ah ayaa loo samaynayaa qof kasta oo isticmaala nidaamka.
Shaqaalaha ma wadaagayaan hal account.

Roles-ka la qorsheeyey:

  -----------------------------------------------------------------------
  Role                                Sharaxaad
  ----------------------------------- -----------------------------------
  Super Admin                         Maamula platform-ka, tenants-ka iyo
                                      subscriptions-ka

  Shop Owner                          Milkiilaha dukaanka; maamula
                                      hawlaha iyo shaqaalaha dukaankiisa

  Manager                             Maamula hawlaha maalinlaha ah ee
                                      dukaanka iyadoo loo eegayo
                                      permissions

  Receptionist                        Diiwaangeliya macaamiisha,
                                      cabbirrada iyo dalabaadka

  Tailor                              Arka dalabaadka loo xilsaaray,
                                      cabbirrada iyo faahfaahinta shaqada

  Cashier                             Diiwaangeliya carbuunka iyo
                                      lacag-bixinnada
  -----------------------------------------------------------------------

Permissions-ka saxda ah ee role kasta waa in la qeexaa marka la
samaynayo API iyo UI. Nidaamku waa inuu taageeraa in qofka loo oggolaado
oo keliya hawlaha shaqadiisa khuseeya.

## 6. Subscription Management

### 6.1 Plans iyo Xaqiijinta Lacag-bixinta

Subscriptions-ku waxay yeelanayaan: - Monthly subscription. - Yearly
subscription.

**Go'aanka la xaqiijiyey:** Lacag-bixinta iyo cusboonaysiinta subscription-ka waa **manual** — Super Admin-ka ayaa gacanta ka xaqiijinaya lacag-bixinta, kadibna cusboonaysiinaya taariikhda bilowga iyo dhammaadka (oo ay ku jirto haddii uu *trial* siinayo dukaanka). Qiimaha plans-ka iyo xaddidaadaha adeegga Super Admin-ku wuu maamuli karaa.

### 6.2 Marka subscription-ku shaqaynayo

Dukaanku wuxuu isticmaali karaa hawlaha uu plan-kiisu oggol yahay,
sida: - Abuurista iyo wax-ka-beddelka xogta. - Diiwaangelinta
macaamiisha. - Abuurista dalabaad. - Maamulka maradaha iyo kaydka. -
Diiwaangelinta lacagaha. - Warbixinnada.

### 6.3 Marka subscription-ku dhaco

**Go'aanka la xaqiijiyey: Read-only access (Option B).**

Marka subscription-ku dhaco: - Milkiilaha iyo shaqaaluhu weli way geli
karaan nidaamka. - Waxay arki karaan xogtii hore. - Waxay arki karaan
macaamiisha, cabbirrada, maradaha, dalabaadka iyo warbixinnada. - Ma
abuuri karaan xog cusub. - Ma beddeli karaan xogtii hore. - Ma
diiwaangelin karaan lacag-bixin cusub. - Nidaamku wuxuu muujinayaa
fariin sheegaysa in subscription-ku dhacay iyo in renewal loo baahan
yahay. - Marka Super Admin xaqiijiyo renewal-ka, awoodihii wax-qorista
si otomaatig ah ayay u soo noqonayaan.

Xannibaadda waa in lagu xaqiijiyaa backend-ka dhammaan endpoints-ka wax
beddela; laguma ekaan karo in badhamada frontend-ka la damiyo.

## 7. Customer Management

Macmiil kasta wuxuu yeelanayaa profile u gaar ah.

Xogta aasaasiga ah: - Magaca macmiilka. - Telefoonka. - Aqoonsi gaar ah
oo macmiil (Customer ID). - Taariikhda diiwaangelinta. - Faahfaahin
dheeraad ah oo ikhtiyaari ah.

Shaqooyinka: - Diiwaangelinta macmiil cusub. - Raadinta macmiil hore. -
Aragidda dalabaadkiisii hore. - Aragidda cabbirradiisa. - Aragidda
lacagaha iyo lacagta ku hartay. - Ku xiridda dalab cusub macmiil hore.

## 8. Measurements Management

Cabbirrada macmiilka waa in digital ahaan loo kaydiyaa, laguna
xiriiriyaa macmiilka iyo dalabka.

Cabbirrada dharka waxay ku xirnaanayaan nooca dharka. Tusaalooyin: -
Shoulder (garab). - Chest (laab). - Waist (dhex). - Sleeve (gacan). -
Length (dherer). - Cabbirro kale oo tailor-ku u baahan yahay.

Nidaamku waa inuu oggolaadaa cabbirro kala duwan iyadoo ku xiran nooca
dharka. Cabbir cusub waa in aan si kama' ah u tirtirin cabbir hore oo
dalab hore lagu sameeyey. Dalab kasta waa inuu haystaa cabbirkii lagu
shaqeeyey ama nuqul (snapshot) ka mid ah cabbirrada waqtigaas.

## 9. Fabric Management iyo Fabric Inventory

### 9.1 Diiwaangelinta marada

Mar kasta oo maro cusub dukaanka timaaddo, hal mar ayaa lagu
diiwaangelinayaa. Macaamiisha marka la diiwaangelinayo marada cusub ma
samaynayaan; waxay ka dooranayaan maradaha horay dukaanka loogu
kaydiyey.

Shaqaalaha gelinaya marada waa inuu buuxiyaa fields kooban: 1. Magaca
marada. 2. Sawirka marada. 3. Tirada guud ee mitirrada la keenay. 4.
Wadarta lacagta lagu soo iibsaday. 5. Wadarta lacagta lagu iibinayo.

Fields-kaas ayaa ah xogta aasaasiga ah ee la gelinayo. Nidaamku gadaal
ayuu ka xisaabinayaa qiimaha mitirkiiba iyo faa'iidada la filayo.

### 9.2 Tusaalaha xisaabta marada

Marada: - Magac: Navy Blue. - Tirada: 30 mitir. - Wadarta qiimaha lagu
soo iibsaday: \$30. - Wadarta qiimaha lagu iibinayo: \$60.

Nidaamku wuxuu xisaabinayaa:

  Xisaab                           Natiijo
  ------------------------------ ---------
  Kharashka mitirkiiba                 \$1
  Qiimaha iibka mitirkiiba             \$2
  Faa'iidada mitirkiiba                \$1
  Kharashka guud                      \$30
  Qiimaha iibka guud                  \$60
  Faa'iidada guud ee la filayo        \$30

Formula-yada: - Cost per meter = Total purchase cost ÷ Total meters. -
Selling price per meter = Total selling value ÷ Total meters. - Expected
profit per meter = Selling price per meter − Cost per meter. - Expected
total profit = Total selling value − Total purchase cost.

### 9.3 Marka marada la isticmaalo

Nooc kasta oo dhar ah waxaa horay loogu qeexayaa qiyaasta caadiga ah ee
marada uu u baahan yahay (Standard Fabric Consumption).

Tusaale: - Shaati: 2 mitir. - Surwaal: 1.5 mitir.

Marka dalab la samaynayo, nidaamku wuxuu si otomaatig ah u soo
jeedinayaa tirada mitirrada ku habboon nooca dharka. Shaqaalaha jarista
(cutting staff) wuxuu awood u yeelanayaa inuu saxo tirada dhabta ah ka
hor inta uusan xaqiijin jarista.

**Go'aanka la xaqiijiyey:** Isticmaalka caadiga ah horay ayaa loo
qeexayaa, shaqaaluhuna wuu sixi karaa ka hor xaqiijinta.

### 9.4 Goorta stock-ga laga jarayo

Mitirrada marada lagama jarayo marka dalabka keliya la abuuro ama marada
la doorto. Waxaa laga jarayaa marka shaqaalaha jaristu xaqiijiyo in
marada dhab ahaan la jaray.

Tusaale: - Stock hore: 30 mitir. - Shaati loo jaray: 2 mitir. - Stock
haray: 28 mitir.

Formula: `Remaining stock = Previous stock − Confirmed used meters`

Haddii dalab la joojiyo ka hor jarista, stock-ga waxba lagama jarayo.
Haddii mar hore la jaray kadibna dalabka la joojiyo, dib-u-celinta
stock-ga waa in lagu sameeyaa oo keliya marka marada la soo celiyey oo
la xaqiijiyey inay dib loo isticmaali karo.

### 9.5 Stock movement history

Nidaamku waa inuu kaydiyaa dhaqdhaqaaq kasta oo stock-ga ah: - Maro
cusub oo la keenay. - Mitirro loo jaray dalab. - Mitirro dib loogu
celiyey kaydka. - Sixitaan stock oo maamulka sameeyey.

Diiwaan kasta waa inuu muujiyo taariikhda, tirada mitirrada, nooca
dhaqdhaqaaqa, dalabka la xiriira iyo user-ka sameeyey.

### 9.6 Low stock alert

Dukaanku waa inuu awoodaa inuu dejiyo heerka digniinta kaydka
(reorder/low-stock threshold). Marka mitirrada haray gaaraan heerkaas
ama ka hooseeyaan, nidaamku wuxuu muujinayaa digniin.

### 9.7 Fabric sales (mitir ahaan) iyo fabric used for tailoring

**Go'aanka la xaqiijiyey:** Marada waxaa si toos ah looga iibin karaa macmiilka **mitir ahaan** (Direct Fabric Sale).

Waa in la kala saaraa: - Maro mitir ahaan si toos ah loo iibiyey. - Maro
loo isticmaalay dalab harqaan.

Labada xaaladoodba stock-ga laanta (`branch_id`) waa laga jarayaa marka iibka ama
jarista la xaqiijiyo, laakiin warbixinnada iyo xisaabta faa'iidada waa
in si kala duwan loo muujiyaa.

## 10. Orders Management

Dalab kasta waa inuu ku xirnaadaa: - Macmiilka. - Nooca dharka. -
Cabbirrada. - Marada la doortay. - Tirada mitirrada la qiyaasay iyo tan
dhabta ah. - Shaqaalaha loo xilsaaray. - Qiimaha guud ee dalabka. -
Carbuunka iyo lacagaha la bixiyey. - Lacagta hartay. - Taariikhda
dalabka. - Taariikhda la filayo in la dhammeeyo. - Xaaladda dalabka.

Tusaalooyin noocyada dharka: shaati, surwaal, suit iyo noocyo kale oo
dukaanku ku dari karo.

### 10.1 Order workflow

Xaaladaha dalabku waxay noqon karaan: 1. Pending -- Dalab la
diiwaangeliyey. 2. Assigned -- Shaqaale harqaan ayaa loo xilsaaray. 3.
In Progress -- Shaqada waa socotaa. 4. Ready -- Dharku waa dhammaaday.
5. Delivered -- Macmiilka ayaa loo wareejiyey.

Xaalado dheeraad ah sida Cancelled ama On Hold waa lagu dari karaa
iyadoo workflow-ga la dhammeystirayo.

### 10.2 Tailor assignment

Milkiilaha, manager-ka ama qofka loo oggolaaday ayaa dalab u xilsaaraya
tailor gaar ah.

Tailor-ku wuxuu arki karaa: - Dalabaadka isaga loo xilsaaray. - Magaca
macmiilka. - Nooca dharka. - Cabbirrada. - Sawirka iyo magaca marada. -
Tirada mitirrada loo qoondeeyey. - Taariikhda la filayo.

Tailor-ku ma arki karo ama ma beddeli karo xogta aan shaqadiisa khusayn
haddii aan permission loo siin.

## 11. Payments iyo Carbuun

Nidaamku waa inuu taageeraa lacag-bixin qaybo ah (partial payments).

Tusaale: - Qiimaha shaati: \$10. - Carbuun la bixiyey: \$4. - Lacagta
hartay: \$6.

Formula: `Remaining balance = Order total − Total payments received`

Macmiilku wuxuu bixin karaa lacag badan waqtiyo kala duwan. Tusaale: -
Bixinta koowaad: \$4. - Bixinta labaad: \$3. - Bixinta ugu dambaysa:
\$3. - Wadarta la bixiyey: \$10. - Lacagta hartay: \$0.

Payment kasta waa inuu noqdaa record gooni ah oo leh: - Dalabka uu la
xiriirayo. - Lacagta la bixiyey. - Taariikhda. - Habka lacag-bixinta
haddii la isticmaalo. - Shaqaalaha diiwaangeliyey.

Nidaamku waa inuu si otomaatig ah u muujiyaa: - Total order amount. -
Total paid. - Remaining balance. - Payment status: Unpaid, Partially
Paid ama Paid.

Receipt waa in laga soo saari karaa lacag-bixin kasta.

## 12. Profit, Revenue iyo Expenses

Nidaamku waa inuu kala saaraa kharashka, qiimaha iibka, dakhliga iyo
faa'iidada. Waa muhiim in aan faa'iido laba jeer loo tirin.

### 12.1 Fabric profit

Tusaalaha 30 mitir: - Kharashka guud: \$30. - Qiimaha iibka guud:
\$60. - Faa'iidada la filayo: \$30. - Kharashka mitirkiiba: \$1. -
Qiimaha iibka mitirkiiba: \$2. - Faa'iidada mitirkiiba: \$1.

Haddii 2 mitir la isticmaalo: - Kharashka marada la isticmaalay: \$2. -
Qiimaha iibka tixraaca ee 2 mitir: \$4. - Farqiga qiimaha: \$2.

Laakiin haddii 2 mitir loo isticmaalay dalab harqaan, \$2-kan si toos ah
looma tirin karo faa'iido la xaqiijiyey ilaa qiimaha dalabka iyo
kharashaadka oo dhan si sax ah loo kala saaro.

### 12.2 Tailoring profit

Dalabka harqaanka, nidaamku waa inuu kala saaraa: - Qiimaha macmiilka
laga qaaday. - Kharashka marada la isticmaalay. - Kharashka shaqada
harqaanka (Labor cost). - Kharashaadka kale ee dalabka. - Faa'iidada saafiga ah ee
dalabka.

**Go'aanka la xaqiijiyey (Labor cost):** Dukaanka ayaa xor u ah qaabka uu u diiwaangelinayo labor cost-ga (tusaale: in dalab kasta si toos ah loo geliyo ama qiimo default ah loogu dejiyo nooca dharka).

Formula guud:
`Order profit = Order revenue − Fabric cost − Labor cost − Other direct costs`

Habka qiimaha marada loogu darayo qiimaha dalabka waa in la qeexaa si
aan marada loogu xisaabin dakhli laba jeer.

### 12.3 Expenses

Dukaanku waa inuu diiwaangelin karaa kharashaadka kale ee ganacsiga,
sida kirada, korontada, qalabka iyo kharashaad kale. Qaybta Expenses
waxay ka caawinaysaa in la helo faa'iidada dhabta ah.

### 12.4 Reports

Warbixinnada la qorsheeyey: - Dakhliga maalinlaha, toddobaadlaha iyo
bille. - Lacagaha la helay iyo kuwa weli lagu leeyahay. - Dalabaadka
socda iyo kuwa dhammaaday. - Isticmaalka maradaha. - Kaydka maradaha. -
Qiimaha kaydka. - Faa'iidada maradaha. - Faa'iidada dalabaadka. -
Kharashaadka dukaanka. - Waxqabadka shaqaalaha.

## 13. Dashboard

### Shop Dashboard

Dashboard-ka dukaanka wuxuu muujin karaa xog kooban oo waxtar leh: -
Tirada macaamiisha. - Dalabaadka cusub. - Dalabaadka socda. - Dalabaadka
diyaar ah. - Lacagta maanta la helay. - Lacagta weli lagu leeyahay. -
Tirada maradaha iyo stock-ga hooseeya. - Kharashaadka iyo faa'iidada
muddada la doortay.

Dashboard-ku waa inuu ku salaysnaadaa xogta tenant-ka hadda galay oo
keliya.

### Super Admin Dashboard

Super Admin dashboard-ku wuxuu muujin karaa: - Tirada dukaamada oo
dhan. - Dukaamada active-ka ah. - Dukaamada subscription-koodu dhacay. -
Subscriptions-ka dhowaan dhacaya. - Monthly iyo yearly subscriptions. -
Dakhliga subscriptions-ka. - Dukaamada cusub.

## 14. Modules-ka nidaamka

Modules-ka waaweyn ee la qorsheeyey:

1.  Dashboard
2.  Customers
3.  Measurements
4.  Fabrics
5.  Fabric Inventory
6.  Orders
7.  Tailors & Assignments
8.  Payments
9.  Expenses
10. Reports
11. Employees & Permissions
12. Shop Settings
13. Super Admin / Tenant Management
14. Subscription Management

Menu-ga dukaanka waa in si fudud loo habeeyaa, lagana fogaadaa in
dhammaan pages-ka submenu ahaan hal mar la soo bandhigo.

## 15. Tech Stack & Database Architecture -- Mabaadi'da

**Technology Stack:** **MERN Stack** (MongoDB, Express.js, React, Node.js).

Qaabka database-ka la doorbiday waa:

**Shared Database + Shared Collections + `tenant_id` (iyo `branch_id` halka ay khusayso)**

Tani waxay ka dhigan tahay in tenants-ku wada isticmaalaan MongoDB database iyo
collections isku mid ah, laakiin records-ka dukaanka lagu kala saaro
`tenant_id`, xogta laantana lagu kala saaro `branch_id`.

Collections-ka la filayo waxaa ka mid ah:

### Platform iyo tenants

-   `tenants`
-   `branches` (oo ku xiran `tenant_id`)
-   `subscriptions`
-   `subscription_plans`
-   `users`
-   `roles`
-   `permissions`

### Dukaanka

-   `shop_settings`
-   `customers` (`tenant_id`)
-   `measurements` (`tenant_id`)
-   `fabrics` (`tenant_id`, `branch_id`)
-   `fabric_stock_movements` (`tenant_id`, `branch_id`)
-   `fabric_sales` (`tenant_id`, `branch_id`)
-   `garment_types` (`tenant_id`)
-   `orders` (`tenant_id`, `branch_id`)
-   `tailor_assignments` (`tenant_id`, `branch_id`)
-   `payments` (`tenant_id`, `branch_id`)
-   `expenses` (`tenant_id`, `branch_id`)

Magacyada iyo qaabka kama dambayska ah ee documents-ka waxaa lagu
go'aaminayaa MongoDB Schema Design-ka. Collection kasta oo xogtiisu tenant gaar u tahay waa
inuu lahaadaa `tenant_id`.

### Xeerarka database-ka

-   Tenant-owned documents waa inay lahaadaan `tenant_id` (iyo `branch_id` marka xogtu laan gaar ah tahay).
-   References (`ObjectId`) waa inay xaqiijiyaan in documents-ka la isku xirayo ay ka
    tirsan yihiin tenant isku mid ah.
-   Unique indexes-ka xogta tenant-ka u gaar ah waa inay `tenant_id`
    ku daraan marka loo baahdo.
-   Stock movement iyo payment records waa in aan si fudud loo tirtirin;
    sixitaannada waa in audit trail lagu sameeyaa.
-   Lacagaha (USD) iyo mitirrada waa in lagu kaydiyaa `Decimal128` (ama integer cents)
    sax ah, lagana fogaadaa floating-point khaladaad.
-   Dalabku waa inuu kaydiyaa nuqul (snapshot) ah qiimaha iyo cabbirrada ee waqtiga
    dalabka si isbeddel dambe uusan u beddelin taariikhda dalabkii hore.

## 16. Security iyo Data Isolation

Shuruudaha amniga: - Authentication ammaan ah. - Password hashing. -
Role-based access control (RBAC). - Tenant isolation oo backend-ka lagu
dhaqan-geliyo. - User kasta waxaa laga helayaa tenant-ka uu ka tirsan
yahay server-side; lama aamini karo `tenant_id` uu browser-ku soo
diray. - API kasta oo tenant data taabanaya waa inuu hubiyaa tenant
ownership. - Super Admin iyo Shop Owner permissions waa in si adag loo
kala saaraa. - Subscription expiry checks waa in backend-ku sameeyaa. -
Audit log loogu talagalay hawlaha muhiimka ah: stock changes, payments,
order changes, user changes iyo subscription changes. - Backups joogto
ah iyo hab restore ah. - Xogta hal tenant marnaba looma oggola inay ka
gudubto tenant kale.

## 17. UI/UX iyo fudaydka isticmaalka

Nidaamku waa inuu noqdaa mid fudud oo shaqaalaha dukaanku si sahlan u
isticmaali karaan.

Mabaadi'da: - **Luqadda:** Nidaamku wuxuu taageerayaa **Somali iyo English** (bilingual toggle). - **Lacagta (Currency):** Nidaamku wuxuu mar walba isticmaalayaa **USD (`$`)**. - Forms kooban; fields aan loo baahnayn ha la soo bandhigin. - Marka maro la diiwaangelinayo, isticmaaluhu wuxuu geliyaa magaca, sawirka, mitirrada, wadarta soo-iibsiga iyo wadarta iibka. -
Qiimaha mitirkiiba, faa'iidada iyo stock-ga haray nidaamku ha
xisaabiyo. - Maradaha macaamiisha laga dooranayo ha lagu soo bandhigo
sawir iyo magac. - Macmiil hore si degdeg ah ha loo raadin karo. -
Cabbirrada iyo dalabka ha noqdaan kuwo si cad loo akhriyi karo. -
Payment summary ha muujiyo total, paid iyo balance. - Tailor-ku ha arko
shaqada loo xilsaaray oo keliya. - Digniin cad ha jirto marka stock-gu
hooseeyo ama subscription-ku dhaco.

## 18. Workflow-ga horumarinta

Habka horumarinta ee la raacayo:

1.  Requirements -- xaqiijinta shuruudaha iyo hab-socodka.
2.  Project Plan -- qorshaha modules-ka iyo marxaladaha.
3.  Database Design (ERD) -- naqshadaynta database-ka.
4.  API Design -- endpoints, permissions iyo data contracts.
5.  Frontend -- dhisidda interface-ka; mock data waa la isticmaali karaa
    marka loo baahdo.
6.  Backend -- business logic, authentication, tenant isolation iyo
    APIs.
7.  Database Implementation -- tables, relations, indexes iyo
    constraints.
8.  Integration -- Frontend → API → Backend → Database.
9.  Testing -- unit, integration, security, tenant isolation iyo browser
    tests.

## 19. Tijaabooyinka muhiimka ah

Ka hor inta aan la adeegsan production, waa in la tijaabiyaa:

### Tenant isolation

-   Tenant A ma arki karo customers-ka Tenant B.
-   Tenant A ma arki karo fabrics ama orders-ka Tenant B.
-   User Tenant A ka tirsan ma beddeli karo record Tenant B.
-   Isku dayga in `tenant_id` la beddelo request-ka ma dhaafi karo
    backend authorization.

### Fabric inventory

-   30 mitir oo \$30 lagu soo iibsaday, \$60-na lagu iibinayo:
    cost/meter = \$1, selling/meter = \$2, expected margin/meter = \$1.
-   Marka 2 mitir la xaqiijiyo in la jaray: stock-gu wuxuu noqdaa 28
    mitir.
-   Dalab aan weli la jarin ma dhimayo stock-ga.
-   Stock movement history wuxuu muujinayaa jarista iyo user-ka
    xaqiijiyey.
-   Stock kama hoos mari karo eber haddii aan si gaar ah loo oggolaan.
-   Sixitaanka stock-gu wuxuu leeyahay sabab iyo audit record.

### Payments

-   Dalab \$10 ah oo \$4 carbuun laga bixiyey wuxuu muujinayaa \$6
    balance.
-   Lacag-bixinno badan waa la isku daraa.
-   Wadarta lacagaha la bixiyey kama badnaan karto xadka la oggol yahay,
    haddii aan overpayment si gaar ah loo taageerin.
-   Receipt-ka lacag-bixinta waa sax.

### Subscription

-   Active subscription wuxuu oggolaanayaa hawlaha plan-ku oggol yahay.
-   Expired subscription wuxuu oggolaanayaa login iyo akhrinta xogta.
-   Expired subscription wuxuu diidayaa create/update/delete iyo
    lacag-bixin cusub.
-   Renewal kadib write access waa soo noqdaa.

## 20. Go'aannada la xaqiijiyey

  -----------------------------------------------------------------------
  Qodob                               Go'aanka
  ----------------------------------- -----------------------------------
  Nooca nidaamka                      Multi-Tenant Tailor Management SaaS

  Tech Stack                          MERN Stack (MongoDB, Express.js,
                                      React, Node.js)

  Currency                            USD (`$`) mar walba

  Luqadda UI-ga                       Somali iyo English (Bilingual)

  Laamaha (Multi-Branch)              Hal dukaan wuxuu yeelan karaa dhowr
                                      laamood (branches)

  Diiwaangelinta dukaamada            Super Admin oo keliya

  Subscription                        Monthly iyo Yearly; xaqiijinta
                                      lacag-bixintu waa manual (Super
                                      Admin)

  Shaqaalaha                          Qof kasta account u gaar ah

  Marka subscription dhaco            Read-only access

  Fabric registration                 Magac, sawir, mitirro, wadarta
                                      purchase cost iyo wadarta selling
                                      value

  Fabric pricing                      Nidaamku si automatic ah ayuu
                                      per-meter u xisaabinayaa

  Fabric selection                    Macmiilka waxaa laga dooranayaa
                                      fabrics horay loo diiwaangeliyey

  Direct Fabric Sales                 Marada waxaa si toos ah looga iibin
                                      karaa mitir ahaan

  Fabric consumption                  Standard consumption per garment,
                                      shaqaaluhuna wuu sixi karaa

  Stock deduction                     Marka jarista la xaqiijiyo

  Labor cost                          Dukaanka ayaa xor u ah qaabka uu u
                                      diiwaangelinayo

  Carbuun                             Partial payments waa la taageerayaa

  Payment balance                     Total − payments received

  Employee accounts                   Accounts kala gaar ah iyo
                                      roles/permissions
  -----------------------------------------------------------------------

## 21. Qodobbada weli u baahan go'aan

Qodobadan si kama dambays ah looma xaqiijin, sidaas darteed waa in aan
loo qaadan shuruudo la go'aamiyey:

1.  Qiimaha rasmiga ah ee Monthly iyo Yearly subscription plans (Super Admin ayaa maamulaya).
2.  Noocyada dharka iyo cabbirrada default-ka ah ee la gelinayo bilowga (dukaanku wuu beddeli karaa).
3.  Habka rasmiga ah ee loo maareeyo refunds, dalab la joojiyey kadib jarista iyo maro dib loo soo celiyey.

------------------------------------------------------------------------

## Gunaanad

Nidaamku waa Multi-Tenant SaaS loogu talagalay dukaamada harqaanka.
Super Admin ayaa maamula diiwaangelinta dukaamada iyo
subscriptions-kooda. Dukaan kasta wuxuu leeyahay xog, shaqaale,
macaamiil, marado, dalabaad iyo lacag-bixin u gaar ah.

Qaybta Fabric Inventory waxaa si gaar ah loogu naqshadaynayaa fudayd:
shaqaaluhu wuxuu geliyaa magaca marada, sawirkeeda, tirada mitirrada,
wadarta lacagta lagu soo iibsaday iyo wadarta lacagta lagu iibinayo.
Nidaamku wuxuu xisaabinayaa qiimaha mitirkiiba iyo faa'iidada la filayo.
Marka marada dalab loo jaro oo jarista la xaqiijiyo, tirada stock-ga si
otomaatig ah ayaa loo dhimayaa.

Nidaamku waa inuu noqdaa mid sahlan in la isticmaalo, xisaabtiisu sax
tahay, xogta tenants-kana si adag u kala ilaaliyo.
