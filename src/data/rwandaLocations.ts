/* src/data/rwandaLocations.ts */

// Updated structure: Province → District → Sector → Cell → Villages
export const RWANDA_LOCATIONS: Record<string, Record<string, Record<string, Record<string, string[]>>>> = {
    "Kigali City": {
        "Gasabo": {
            "Bumbogo": {
                "Bumbogo Cell": ["Bumbogo Village", "Kavumu", "Nyagasozi", "Rwintare"],
                "Kanyinya": ["Kanyinya", "Kinyaga", "Marembo", "Nyarurama"],
            },
            "Gatsata": {
                "Gatsata Cell": ["Gatsata", "Kabuga", "Kagasa", "Rugando"],
            },
            "Gikomero": {
                "Gikomero Cell": ["Gikomero", "Nyakabungo", "Rugarama", "Rwankuba"],
            },
            "Gisozi": {
                "Gisozi Cell": ["Gisozi", "Kabeza", "Kigabiro", "Rugarama"],
            },
            "Jabana": {
                "Jabana Cell": ["Jabana", "Kibaza", "Muyange", "Rwampara"],
            },
            "Jali": {
                "Jali Cell": ["Jali", "Kamatamu", "Karuruma", "Rwintare"],
            },
            "Kacyiru": {
                "Kacyiru I": ["Kacyiru I Village", "Kacyiru II", "Kacyiru III"],
                "Kacyiru II": ["Kacyiru II Village", "Kamutwa", "Nyarutarama"],
            },
            "Kimihurura": {
                "Kimihurura I": ["Kimihurura I", "Kimihurura II", "Kimihurura III"],
                "Kimihurura II": ["Kimihurura II Village", "Kisimenti", "Kiyovu"],
            },
            "Kinyinya": {
                "Kinyinya Cell": ["Kinyinya", "Ndera", "Nyacyonga", "Rwanzekuma"],
            },
            "Ndera": {
                "Ndera Cell": ["Ndera", "Gahanga", "Kabataba", "Rutunga"],
            },
            "Nduba": {
                "Nduba Cell": ["Nduba", "Gasharu", "Nyakabungo", "Rwintare"],
            },
            "Rusororo": {
                "Rusororo Cell": ["Rusororo", "Kibagabaga", "Nyagasambu", "Rugarama"],
            },
            "Rutunga": {
                "Rutunga Cell": ["Rutunga", "Gahanga", "Nyarurama", "Rwintare"],
            },
            "Kimiromko": {
                "Kimiromko Cell": ["Kimiromko", "Kabeza", "Nyabisindu", "Rwankuba"],
            },
            "Remera": {
                "Remera I": ["Remera I", "Remera II", "Remera III"],
                "Remera II": ["Remera II Village", "Kigali", "Nyarugunga"],
            },
        },
        "Kicukiro": {
            "Gahanga": {
                "Gahanga Cell": ["Gahanga", "Gatare", "Muyange", "Rwintare"],
            },
            "Gatenga": {
                "Gatenga Cell": ["Gatenga", "Kabeza", "Kicukiro", "Ruhanga"],
            },
            "Gikondo": {
                "Gikondo Cell": ["Gikondo", "Kagarama", "Nyarugunga", "Rwampara"],
            },
            "Kagarama": {
                "Kagarama Cell": ["Kagarama", "Kabeza", "Karuruma", "Nyakabungo"],
            },
            "Kanombe": {
                "Kanombe I": ["Kanombe I", "Kanombe II", "Kanombe III"],
                "Kanombe II": ["Kanombe II Village", "Kibaza", "Nyacyonga"],
            },
            "Kicukiro": {
                "Kicukiro Cell": ["Kicukiro", "Kabeza", "Nyarurama", "Rwintare"],
            },
            "Kigarama": {
                "Kigarama Cell": ["Kigarama", "Gasharu", "Nyabisindu", "Rugarama"],
            },
            "Masaka": {
                "Masaka Cell": ["Masaka", "Kabataba", "Muyange", "Rwankuba"],
            },
            "Niboye": {
                "Niboye Cell": ["Niboye", "Kigali", "Nyakabungo", "Ruhanga"],
            },
            "Nyarugunga": {
                "Nyarugunga Cell": ["Nyarugunga", "Kabeza", "Rwintare", "Rwampara"],
            },
        },
        "Nyarugenge": {
            "Gitega": {
                "Gitega Cell": ["Gitega", "Kabeza", "Nyabisindu", "Rugarama"],
            },
            "Kanyinya": {
                "Kanyinya Cell": ["Kanyinya", "Kabataba", "Nyarurama", "Rwintare"],
            },
            "Kigali": {
                "Kigali Cell": ["Kigali", "Gasharu", "Muyange", "Rwankuba"],
            },
            "Kimisagara": {
                "Kimisagara Cell": ["Kimisagara", "Kabeza", "Nyakabungo", "Ruhanga"],
            },
            "Mageragere": {
                "Mageragere Cell": ["Mageragere", "Kigali", "Rwintare", "Rwampara"],
            },
            "Muhima": {
                "Muhima Cell": ["Muhima", "Gasharu", "Nyabisindu", "Rugarama"],
            },
            "Nyakabanda": {
                "Nyakabanda Cell": ["Nyakabanda", "Kabataba", "Nyarurama", "Rwankuba"],
            },
            "Nyamirambo": {
                "Nyamirambo I": ["Nyamirambo I", "Nyamirambo II", "Nyamirambo III"],
                "Nyamirambo II": ["Nyamirambo II Village", "Kabeza", "Ruhanga"],
            },
            "Nyarugenge": {
                "Nyarugenge Cell": ["Nyarugenge", "Gasharu", "Nyakabungo", "Rwintare"],
            },
            "Rwezamenyo": {
                "Rwezamenyo Cell": ["Rwezamenyo", "Kabeza", "Muyange", "Rugarama"],
            },
        },
    },
    "Eastern Province": {
        "Bugesera": {
            "Gashora": {
                "Gashora Cell": ["Gashora", "Kabeza", "Nyabisindu", "Rugarama"],
            },
            "Juru": {
                "Juru Cell": ["Juru", "Kabataba", "Nyarurama", "Rwintare"],
            },
            "Kamabuye": {
                "Kamabuye Cell": ["Kamabuye", "Kigali", "Muyange", "Rwankuba"],
            },
            "Ntarama": {
                "Ntarama Cell": ["Ntarama", "Gasharu", "Nyakabungo", "Ruhanga"],
            },
            "Mareba": {
                "Mareba Cell": ["Mareba", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Mayange": {
                "Mayange Cell": ["Mayange", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Musenyi": {
                "Musenyi Cell": ["Musenyi", "Gasharu", "Nyabisindu", "Rwankuba"],
            },
            "Mwogo": {
                "Mwogo Cell": ["Mwogo", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Ngeruka": {
                "Ngeruka Cell": ["Ngeruka", "Kabataba", "Nyakabungo", "Rwintare"],
            },
            "Nyamata": {
                "Nyamata Cell": ["Nyamata", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Nyarugenge": {
                "Nyarugenge Cell": ["Nyarugenge", "Gasharu", "Rwankuba", "Rwampara"],
            },
            "Rilima": {
                "Rilima Cell": ["Rilima", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Ruhuha": {
                "Ruhuha Cell": ["Ruhuha", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Rweru": {
                "Rweru Cell": ["Rweru", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Shyara": {
                "Shyara Cell": ["Shyara", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
        },
        "Gatsibo": {
            "Gasange": {
                "Gasange Cell": ["Gasange", "Kabeza", "Nyabisindu", "Rugarama"],
            },
            "Gatsibo": {
                "Gatsibo Cell": ["Gatsibo", "Kabataba", "Nyarurama", "Rwintare"],
            },
            "Gitoki": {
                "Gitoki Cell": ["Gitoki", "Kigali", "Muyange", "Rwankuba"],
            },
            "Kabatwa": {
                "Kabatwa Cell": ["Kabatwa", "Gasharu", "Nyakabungo", "Ruhanga"],
            },
            "Kageyo": {
                "Kageyo Cell": ["Kageyo", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Kiramuruzi": {
                "Kiramuruzi Cell": ["Kiramuruzi", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Kiziguro": {
                "Kiziguro Cell": ["Kiziguro", "Gasharu", "Nyabisindu", "Rwankuba"],
            },
            "Muhura": {
                "Muhura Cell": ["Muhura", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Murambi": {
                "Murambi Cell": ["Murambi", "Kabataba", "Nyakabungo", "Rwintare"],
            },
            "Ngarama": {
                "Ngarama Cell": ["Ngarama", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Nyagihanga": {
                "Nyagihanga Cell": ["Nyagihanga", "Gasharu", "Rwankuba", "Rwampara"],
            },
            "Remera": {
                "Remera Cell": ["Remera", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Rugarama": {
                "Rugarama Cell": ["Rugarama", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Rwimbogo": {
                "Rwimbogo Cell": ["Rwimbogo", "Gasharu", "Nyarurama", "Rugarama"],
            },
        },
        "Kayonza": {
            "Gahini": {
                "Gahini Cell": ["Gahini", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Kabare": {
                "Kabare Cell": ["Kabare", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Kabarondo": {
                "Kabarondo Cell": ["Kabarondo", "Kigali", "Nyabisindu", "Rwintare"],
            },
            "Mukarange": {
                "Mukarange Cell": ["Mukarange", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Murama": {
                "Murama Cell": ["Murama", "Kabeza", "Rwankuba", "Rwampara"],
            },
            "Murundi": {
                "Murundi Cell": ["Murundi", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Mwiri": {
                "Mwiri Cell": ["Mwiri", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Ndego": {
                "Ndego Cell": ["Ndego", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Nyamirama": {
                "Nyamirama Cell": ["Nyamirama", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Ruramira": {
                "Ruramira Cell": ["Ruramira", "Kigali", "Muyange", "Ruhanga"],
            },
            "Rwinkwavu": {
                "Rwinkwavu Cell": ["Rwinkwavu", "Gasharu", "Rwintare", "Rwampara"],
            },
        },
        "Kirehe": {
            "Gahara": {
                "Gahara Cell": ["Gahara", "Kabeza", "Nyabisindu", "Rugarama"],
            },
            "Gatore": {
                "Gatore Cell": ["Gatore", "Kabataba", "Nyarurama", "Rwintare"],
            },
            "Kigarama": {
                "Kigarama Cell": ["Kigarama", "Kigali", "Muyange", "Rwankuba"],
            },
            "Kigina": {
                "Kigina Cell": ["Kigina", "Gasharu", "Nyakabungo", "Ruhanga"],
            },
            "Kirehe": {
                "Kirehe Cell": ["Kirehe", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Mahama": {
                "Mahama Cell": ["Mahama", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Mpanga": {
                "Mpanga Cell": ["Mpanga", "Gasharu", "Nyabisindu", "Rwankuba"],
            },
            "Musaza": {
                "Musaza Cell": ["Musaza", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Mushikiri": {
                "Mushikiri Cell": ["Mushikiri", "Kabataba", "Nyakabungo", "Rwintare"],
            },
            "Nasho": {
                "Nasho Cell": ["Nasho", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Nyamugari": {
                "Nyamugari Cell": ["Nyamugari", "Gasharu", "Rwankuba", "Rwampara"],
            },
            "Nyarubuye": {
                "Nyarubuye Cell": ["Nyarubuye", "Kabeza", "Muyange", "Ruhanga"],
            },
        },
        "Ngoma": {
            "Gashanda": {
                "Gashanda Cell": ["Gashanda", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Jarama": {
                "Jarama Cell": ["Jarama", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Karembo": {
                "Karembo Cell": ["Karembo", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Kazo": {
                "Kazo Cell": ["Kazo", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Kibungo": {
                "Kibungo Cell": ["Kibungo", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Mugesera": {
                "Mugesera Cell": ["Mugesera", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Murama": {
                "Murama Cell": ["Murama", "Kabeza", "Nyabisindu", "Rwankuba"],
            },
            "Mutenderi": {
                "Mutenderi Cell": ["Mutenderi", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Remera": {
                "Remera Cell": ["Remera", "Kigali", "Nyakabungo", "Rwintare"],
            },
            "Rukira": {
                "Rukira Cell": ["Rukira", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Rukumberi": {
                "Rukumberi Cell": ["Rukumberi", "Kabeza", "Rwankuba", "Rwampara"],
            },
            "Zaza": {
                "Zaza Cell": ["Zaza", "Kabataba", "Muyange", "Ruhanga"],
            },
        },
        "Nyagatare": {
            "Gatunda": {
                "Gatunda Cell": ["Gatunda", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Karama": {
                "Karama Cell": ["Karama", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Karangazi": {
                "Karangazi Cell": ["Karangazi", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Katabagemu": {
                "Katabagemu Cell": ["Katabagemu", "Kigali", "Muyange", "Ruhanga"],
            },
            "Matimba": {
                "Matimba Cell": ["Matimba", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Mimuri": {
                "Mimuri Cell": ["Mimuri", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Mukama": {
                "Mukama Cell": ["Mukama", "Kabataba", "Nyabisindu", "Rwankuba"],
            },
            "Musheri": {
                "Musheri Cell": ["Musheri", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Nyagatare": {
                "Nyagatare Cell": ["Nyagatare", "Kabeza", "Nyakabungo", "Rwintare"],
            },
            "Rukomo": {
                "Rukomo Cell": ["Rukomo", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Rwempasha": {
                "Rwempasha Cell": ["Rwempasha", "Kigali", "Rwankuba", "Rwampara"],
            },
            "Rwimiyaga": {
                "Rwimiyaga Cell": ["Rwimiyaga", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Tabagwe": {
                "Tabagwe Cell": ["Tabagwe", "Kabeza", "Nyabisindu", "Rwintare"],
            },
        },
        "Rwamagana": {
            "Fumbwe": {
                "Fumbwe Cell": ["Fumbwe", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Gahengeri": {
                "Gahengeri Cell": ["Gahengeri", "Kigali", "Nyakabungo", "Rwankuba"],
            },
            "Gishari": {
                "Gishari Cell": ["Gishari", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Karenge": {
                "Karenge Cell": ["Karenge", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Kigabiro": {
                "Kigabiro Cell": ["Kigabiro", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Muhazi": {
                "Muhazi Cell": ["Muhazi", "Gasharu", "Nyabisindu", "Rwankuba"],
            },
            "Munyaga": {
                "Munyaga Cell": ["Munyaga", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Munyiginya": {
                "Munyiginya Cell": ["Munyiginya", "Kabataba", "Nyakabungo", "Rwintare"],
            },
            "Musha": {
                "Musha Cell": ["Musha", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Muyumbu": {
                "Muyumbu Cell": ["Muyumbu", "Gasharu", "Rwankuba", "Rwampara"],
            },
            "Mwulire": {
                "Mwulire Cell": ["Mwulire", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Nyakariro": {
                "Nyakariro Cell": ["Nyakariro", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Nzige": {
                "Nzige Cell": ["Nzige", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Rubona": {
                "Rubona Cell": ["Rubona", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
        },
    },
    "Northern Province": {
        "Burera": {
            "Bungwe": {
                "Bungwe Cell": ["Bungwe", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Butaro": {
                "Butaro Cell": ["Butaro", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Cyanika": {
                "Cyanika Cell": ["Cyanika", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Cyeru": {
                "Cyeru Cell": ["Cyeru", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Gahunga": {
                "Gahunga Cell": ["Gahunga", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Gatebe": {
                "Gatebe Cell": ["Gatebe", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Gitovu": {
                "Gitovu Cell": ["Gitovu", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Kagogo": {
                "Kagogo Cell": ["Kagogo", "Kabeza", "Nyabisindu", "Rwankuba"],
            },
            "Kinoni": {
                "Kinoni Cell": ["Kinoni", "Kabataba", "Nyakabungo", "Rwintare"],
            },
            "Kinyababa": {
                "Kinyababa Cell": ["Kinyababa", "Kigali", "Muyange", "Ruhanga"],
            },
            "Kivuye": {
                "Kivuye Cell": ["Kivuye", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Nemba": {
                "Nemba Cell": ["Nemba", "Kabeza", "Rwankuba", "Rwampara"],
            },
            "Rugarama": {
                "Rugarama Cell": ["Rugarama", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Rugendabari": {
                "Rugendabari Cell": ["Rugendabari", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Ruhunde": {
                "Ruhunde Cell": ["Ruhunde", "Kabeza", "Nyakabungo", "Rugarama"],
            },
            "Rusarabuye": {
                "Rusarabuye Cell": ["Rusarabuye", "Kabataba", "Nyarurama", "Rwankuba"],
            },
            "Rwerere": {
                "Rwerere Cell": ["Rwerere", "Kigali", "Rwintare", "Rwampara"],
            },
        },
        "Gakenke": {
            "Busengo": {
                "Busengo Cell": ["Busengo", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Coko": {
                "Coko Cell": ["Coko", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Cyabingo": {
                "Cyabingo Cell": ["Cyabingo", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Gakenke": {
                "Gakenke Cell": ["Gakenke", "Kigali", "Nyakabungo", "Rwankuba"],
            },
            "Gashenyi": {
                "Gashenyi Cell": ["Gashenyi", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Mugunga": {
                "Mugunga Cell": ["Mugunga", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Janja": {
                "Janja Cell": ["Janja", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Kamubuga": {
                "Kamubuga Cell": ["Kamubuga", "Gasharu", "Nyabisindu", "Rwankuba"],
            },
            "Karambo": {
                "Karambo Cell": ["Karambo", "Kabeza", "Nyakabungo", "Rwintare"],
            },
            "Kivuruga": {
                "Kivuruga Cell": ["Kivuruga", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Mataba": {
                "Mataba Cell": ["Mataba", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Minazi": {
                "Minazi Cell": ["Minazi", "Gasharu", "Rwankuba", "Rwampara"],
            },
            "Muhondo": {
                "Muhondo Cell": ["Muhondo", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Muyongwe": {
                "Muyongwe Cell": ["Muyongwe", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Muzo": {
                "Muzo Cell": ["Muzo", "Gasharu", "Nyakabungo", "Rugarama"],
            },
            "Nemba": {
                "Nemba Cell": ["Nemba", "Kabeza", "Nyarurama", "Rwankuba"],
            },
            "Ruli": {
                "Ruli Cell": ["Ruli", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Rusasa": {
                "Rusasa Cell": ["Rusasa", "Kigali", "Muyange", "Ruhanga"],
            },
            "Shyira": {
                "Shyira Cell": ["Shyira", "Gasharu", "Nyabisindu", "Rwintare"],
            },
        },
        "Gicumbi": {
            "Bukure": {
                "Bukure Cell": ["Bukure", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Bwisige": {
                "Bwisige Cell": ["Bwisige", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Byumba": {
                "Byumba Cell": ["Byumba", "Kigali", "Muyange", "Ruhanga"],
            },
            "Cyumba": {
                "Cyumba Cell": ["Cyumba", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Giti": {
                "Giti Cell": ["Giti", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Kaniga": {
                "Kaniga Cell": ["Kaniga", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Manyagiro": {
                "Manyagiro Cell": ["Manyagiro", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Miyove": {
                "Miyove Cell": ["Miyove", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Kageyo": {
                "Kageyo Cell": ["Kageyo", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Mukarange": {
                "Mukarange Cell": ["Mukarange", "Kigali", "Nyabisindu", "Rwintare"],
            },
            "Muko": {
                "Muko Cell": ["Muko", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Mutete": {
                "Mutete Cell": ["Mutete", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Nyamiyaga": {
                "Nyamiyaga Cell": ["Nyamiyaga", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Nyankenke": {
                "Nyankenke Cell": ["Nyankenke", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Rubaya": {
                "Rubaya Cell": ["Rubaya", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Rukomo": {
                "Rukomo Cell": ["Rukomo", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Rushaki": {
                "Rushaki Cell": ["Rushaki", "Kigali", "Nyakabungo", "Rwankuba"],
            },
            "Rutare": {
                "Rutare Cell": ["Rutare", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Ruvune": {
                "Ruvune Cell": ["Ruvune", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Rwanda": {
                "Rwanda Cell": ["Rwanda", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Shangasha": {
                "Shangasha Cell": ["Shangasha", "Gasharu", "Nyarurama", "Rugarama"],
            },
        },
        "Musanze": {
            "Busogo": {
                "Busogo Cell": ["Busogo", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Cuve": {
                "Cuve Cell": ["Cuve", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Gacaca": {
                "Gacaca Cell": ["Gacaca", "Kigali", "Rwintare", "Rwampara"],
            },
            "Gashaki": {
                "Gashaki Cell": ["Gashaki", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Gataraga": {
                "Gataraga Cell": ["Gataraga", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Kimonyi": {
                "Kimonyi Cell": ["Kimonyi", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Kinigi": {
                "Kinigi Cell": ["Kinigi", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Muhoza": {
                "Muhoza Cell": ["Muhoza", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Muko": {
                "Muko Cell": ["Muko", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Musanze": {
                "Musanze Cell": ["Musanze", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Nkotsi": {
                "Nkotsi Cell": ["Nkotsi", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Nyange": {
                "Nyange Cell": ["Nyange", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Remera": {
                "Remera Cell": ["Remera", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Rwaza": {
                "Rwaza Cell": ["Rwaza", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Shingiro": {
                "Shingiro Cell": ["Shingiro", "Kabeza", "Nyarurama", "Rugarama"],
            },
        },
        "Rulindo": {
            "Base": {
                "Base Cell": ["Base", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Burega": {
                "Burega Cell": ["Burega", "Kigali", "Muyange", "Ruhanga"],
            },
            "Bushoki": {
                "Bushoki Cell": ["Bushoki", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Buyoga": {
                "Buyoga Cell": ["Buyoga", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Cyinzuzi": {
                "Cyinzuzi Cell": ["Cyinzuzi", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Cyungo": {
                "Cyungo Cell": ["Cyungo", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Kinihira": {
                "Kinihira Cell": ["Kinihira", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Kisaro": {
                "Kisaro Cell": ["Kisaro", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Masoro": {
                "Masoro Cell": ["Masoro", "Kigali", "Nyabisindu", "Rwintare"],
            },
            "Mbogo": {
                "Mbogo Cell": ["Mbogo", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Murambi": {
                "Murambi Cell": ["Murambi", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Ngoma": {
                "Ngoma Cell": ["Ngoma", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Ntarabana": {
                "Ntarabana Cell": ["Ntarabana", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Rukozo": {
                "Rukozo Cell": ["Rukozo", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Rusiga": {
                "Rusiga Cell": ["Rusiga", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Shyorongi": {
                "Shyorongi Cell": ["Shyorongi", "Kigali", "Nyakabungo", "Rwankuba"],
            },
            "Tumba": {
                "Tumba Cell": ["Tumba", "Gasharu", "Muyange", "Ruhanga"],
            },
        },
    },
    "Southern Province": {
        "Gisagara": {
            "Gikonko": {
                "Gikonko Cell": ["Gikonko", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Gishubi": {
                "Gishubi Cell": ["Gishubi", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Kansi": {
                "Kansi Cell": ["Kansi", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Kibilizi": {
                "Kibilizi Cell": ["Kibilizi", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Kigembe": {
                "Kigembe Cell": ["Kigembe", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Mamba": {
                "Mamba Cell": ["Mamba", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Muganza": {
                "Muganza Cell": ["Muganza", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Mugombwa": {
                "Mugombwa Cell": ["Mugombwa", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Mukindo": {
                "Mukindo Cell": ["Mukindo", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Musha": {
                "Musha Cell": ["Musha", "Kigali", "Muyange", "Ruhanga"],
            },
            "Ndora": {
                "Ndora Cell": ["Ndora", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Nyanza": {
                "Nyanza Cell": ["Nyanza", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Save": {
                "Save Cell": ["Save", "Kabataba", "Nyarurama", "Rugarama"],
            },
        },
        "Huye": {
            "Gishamvu": {
                "Gishamvu Cell": ["Gishamvu", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Huye": {
                "Huye Cell": ["Huye", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Karama": {
                "Karama Cell": ["Karama", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Kigoma": {
                "Kigoma Cell": ["Kigoma", "Kigali", "Nyabisindu", "Rwintare"],
            },
            "Kinazi": {
                "Kinazi Cell": ["Kinazi", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Maraba": {
                "Maraba Cell": ["Maraba", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Mbazi": {
                "Mbazi Cell": ["Mbazi", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Mukura": {
                "Mukura Cell": ["Mukura", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Ngoma": {
                "Ngoma Cell": ["Ngoma", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Ruhashya": {
                "Ruhashya Cell": ["Ruhashya", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Rusatira": {
                "Rusatira Cell": ["Rusatira", "Kigali", "Nyakabungo", "Rwankuba"],
            },
            "Rwaniro": {
                "Rwaniro Cell": ["Rwaniro", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Tumba": {
                "Tumba Cell": ["Tumba", "Kabeza", "Rwintare", "Rwampara"],
            },
        },
        "Kamonyi": {
            "Gacurabwenge": {
                "Gacurabwenge Cell": ["Gacurabwenge", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Karama": {
                "Karama Cell": ["Karama", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Kayenzi": {
                "Kayenzi Cell": ["Kayenzi", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Kayumbu": {
                "Kayumbu Cell": ["Kayumbu", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Mugina": {
                "Mugina Cell": ["Mugina", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Musambira": {
                "Musambira Cell": ["Musambira", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Ngamba": {
                "Ngamba Cell": ["Ngamba", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Nyamiyaga": {
                "Nyamiyaga Cell": ["Nyamiyaga", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Nyarubaka": {
                "Nyarubaka Cell": ["Nyarubaka", "Kigali", "Muyange", "Ruhanga"],
            },
            "Rugalika": {
                "Rugalika Cell": ["Rugalika", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Rukoma": {
                "Rukoma Cell": ["Rukoma", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Runda": {
                "Runda Cell": ["Runda", "Kabataba", "Nyarurama", "Rugarama"],
            },
        },
        "Muhanga": {
            "Cyeza": {
                "Cyeza Cell": ["Cyeza", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Kabacuzi": {
                "Kabacuzi Cell": ["Kabacuzi", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Kibangu": {
                "Kibangu Cell": ["Kibangu", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Kiyumba": {
                "Kiyumba Cell": ["Kiyumba", "Kigali", "Nyabisindu", "Rwintare"],
            },
            "Muhanga": {
                "Muhanga Cell": ["Muhanga", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Mushishiro": {
                "Mushishiro Cell": ["Mushishiro", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Nyabinoni": {
                "Nyabinoni Cell": ["Nyabinoni", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Nyamabuye": {
                "Nyamabuye Cell": ["Nyamabuye", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Nyarusange": {
                "Nyarusange Cell": ["Nyarusange", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Rongi": {
                "Rongi Cell": ["Rongi", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Shyogwe": {
                "Shyogwe Cell": ["Shyogwe", "Kigali", "Nyakabungo", "Rwankuba"],
            },
        },
        "Nyamagabe": {
            "Buruhukiro": {
                "Buruhukiro Cell": ["Buruhukiro", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Cyanika": {
                "Cyanika Cell": ["Cyanika", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Gatare": {
                "Gatare Cell": ["Gatare", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Kaduha": {
                "Kaduha Cell": ["Kaduha", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Kamegeli": {
                "Kamegeli Cell": ["Kamegeli", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Kibirizi": {
                "Kibirizi Cell": ["Kibirizi", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Kibumbwe": {
                "Kibumbwe Cell": ["Kibumbwe", "Kigali", "Rwintare", "Rwampara"],
            },
            "Kitabi": {
                "Kitabi Cell": ["Kitabi", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Mbazi": {
                "Mbazi Cell": ["Mbazi", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Mugano": {
                "Mugano Cell": ["Mugano", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Musange": {
                "Musange Cell": ["Musange", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Musebeya": {
                "Musebeya Cell": ["Musebeya", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Mushubi": {
                "Mushubi Cell": ["Mushubi", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Nkomane": {
                "Nkomane Cell": ["Nkomane", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Gasaka": {
                "Gasaka Cell": ["Gasaka", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Tare": {
                "Tare Cell": ["Tare", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Uwinkingi": {
                "Uwinkingi Cell": ["Uwinkingi", "Kabataba", "Rwintare", "Rwampara"],
            },
        },
        "Nyanza": {
            "Busasamana": {
                "Busasamana Cell": ["Busasamana", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Busoro": {
                "Busoro Cell": ["Busoro", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Cyabakamyi": {
                "Cyabakamyi Cell": ["Cyabakamyi", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Kibirizi": {
                "Kibirizi Cell": ["Kibirizi", "Kigali", "Muyange", "Ruhanga"],
            },
            "Kigoma": {
                "Kigoma Cell": ["Kigoma", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Mukingo": {
                "Mukingo Cell": ["Mukingo", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Muyira": {
                "Muyira Cell": ["Muyira", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Ntyazo": {
                "Ntyazo Cell": ["Ntyazo", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Nyagisozi": {
                "Nyagisozi Cell": ["Nyagisozi", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Rwabicuma": {
                "Rwabicuma Cell": ["Rwabicuma", "Kabataba", "Rwintare", "Rwampara"],
            },
        },
        "Nyaruguru": {
            "Cyahinda": {
                "Cyahinda Cell": ["Cyahinda", "Kigali", "Nyabisindu", "Rwintare"],
            },
            "Busanze": {
                "Busanze Cell": ["Busanze", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Kibeho": {
                "Kibeho Cell": ["Kibeho", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Mata": {
                "Mata Cell": ["Mata", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Muganza": {
                "Muganza Cell": ["Muganza", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Munini": {
                "Munini Cell": ["Munini", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Ngera": {
                "Ngera Cell": ["Ngera", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Ngoma": {
                "Ngoma Cell": ["Ngoma", "Kigali", "Nyakabungo", "Rwankuba"],
            },
            "Nyabimata": {
                "Nyabimata Cell": ["Nyabimata", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Nyagisozi": {
                "Nyagisozi Cell": ["Nyagisozi", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Rusenge": {
                "Rusenge Cell": ["Rusenge", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Ruheru": {
                "Ruheru Cell": ["Ruheru", "Gasharu", "Nyarurama", "Rugarama"],
            },
        },
        "Ruhango": {
            "Bweramana": {
                "Bweramana Cell": ["Bweramana", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Byimana": {
                "Byimana Cell": ["Byimana", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Kabagari": {
                "Kabagari Cell": ["Kabagari", "Kigali", "Rwintare", "Rwampara"],
            },
            "Kinazi": {
                "Kinazi Cell": ["Kinazi", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Mbuye": {
                "Mbuye Cell": ["Mbuye", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Mwendo": {
                "Mwendo Cell": ["Mwendo", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Ntongwe": {
                "Ntongwe Cell": ["Ntongwe", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Ruhango": {
                "Ruhango Cell": ["Ruhango", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Shiniro": {
                "Shiniro Cell": ["Shiniro", "Kabataba", "Nyabisindu", "Rwintare"],
            },
        },
    },
    "Western Province": {
        "Karongi": {
            "Bwishyura": {
                "Bwishyura Cell": ["Bwishyura", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Gashari": {
                "Gashari Cell": ["Gashari", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Gishyita": {
                "Gishyita Cell": ["Gishyita", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Gisovu": {
                "Gisovu Cell": ["Gisovu", "Kigali", "Rwintare", "Rwampara"],
            },
            "Mubuga": {
                "Mubuga Cell": ["Mubuga", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Murambi": {
                "Murambi Cell": ["Murambi", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Murundi": {
                "Murundi Cell": ["Murundi", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Mutuntu": {
                "Mutuntu Cell": ["Mutuntu", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Rubengera": {
                "Rubengera Cell": ["Rubengera", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Rugabano": {
                "Rugabano Cell": ["Rugabano", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Ruganda": {
                "Ruganda Cell": ["Ruganda", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Rwankuba": {
                "Rwankuba Cell": ["Rwankuba", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Twumba": {
                "Twumba Cell": ["Twumba", "Kabeza", "Muyange", "Ruhanga"],
            },
        },
        "Ngororero": {
            "Bwira": {
                "Bwira Cell": ["Bwira", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Gatumba": {
                "Gatumba Cell": ["Gatumba", "Kigali", "Nyabisindu", "Rwintare"],
            },
            "Hindiro": {
                "Hindiro Cell": ["Hindiro", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Kabaya": {
                "Kabaya Cell": ["Kabaya", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Kageyo": {
                "Kageyo Cell": ["Kageyo", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Kavumu": {
                "Kavumu Cell": ["Kavumu", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Matyazo": {
                "Matyazo Cell": ["Matyazo", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Muhanda": {
                "Muhanda Cell": ["Muhanda", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Muhororo": {
                "Muhororo Cell": ["Muhororo", "Kigali", "Nyakabungo", "Rwankuba"],
            },
            "Ngororero": {
                "Ngororero Cell": ["Ngororero", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Ndaro": {
                "Ndaro Cell": ["Ndaro", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Nyange": {
                "Nyange Cell": ["Nyange", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Sovu": {
                "Sovu Cell": ["Sovu", "Gasharu", "Nyarurama", "Rugarama"],
            },
        },
        "Nyabihu": {
            "Bigogwe": {
                "Bigogwe Cell": ["Bigogwe", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Jenda": {
                "Jenda Cell": ["Jenda", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Jomba": {
                "Jomba Cell": ["Jomba", "Kigali", "Rwintare", "Rwampara"],
            },
            "Kabatwa": {
                "Kabatwa Cell": ["Kabatwa", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Karago": {
                "Karago Cell": ["Karago", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Kintobo": {
                "Kintobo Cell": ["Kintobo", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Mukamira": {
                "Mukamira Cell": ["Mukamira", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Muringa": {
                "Muringa Cell": ["Muringa", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Rambura": {
                "Rambura Cell": ["Rambura", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Rurembo": {
                "Rurembo Cell": ["Rurembo", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Shyira": {
                "Shyira Cell": ["Shyira", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
        },
        "Nyamasheke": {
            "Bushekeri": {
                "Bushekeri Cell": ["Bushekeri", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Bushenge": {
                "Bushenge Cell": ["Bushenge", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Cyato": {
                "Cyato Cell": ["Cyato", "Kigali", "Nyabisindu", "Rwintare"],
            },
            "Gihombo": {
                "Gihombo Cell": ["Gihombo", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Kagano": {
                "Kagano Cell": ["Kagano", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Kanjongo": {
                "Kanjongo Cell": ["Kanjongo", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Karambi": {
                "Karambi Cell": ["Karambi", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Kirimbi": {
                "Kirimbi Cell": ["Kirimbi", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Macuba": {
                "Macuba Cell": ["Macuba", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Mahembe": {
                "Mahembe Cell": ["Mahembe", "Kigali", "Nyakabungo", "Rwankuba"],
            },
            "Nyabitekeri": {
                "Nyabitekeri Cell": ["Nyabitekeri", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Shangi": {
                "Shangi Cell": ["Shangi", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Ruharambuga": {
                "Ruharambuga Cell": ["Ruharambuga", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Rangiro": {
                "Rangiro Cell": ["Rangiro", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Tyazo": {
                "Tyazo Cell": ["Tyazo", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
        },
        "Rubavu": {
            "Bugeshi": {
                "Bugeshi Cell": ["Bugeshi", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Busasamana": {
                "Busasamana Cell": ["Busasamana", "Kigali", "Rwintare", "Rwampara"],
            },
            "Cyanzarwe": {
                "Cyanzarwe Cell": ["Cyanzarwe", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Gisenyi": {
                "Gisenyi Cell": ["Gisenyi", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Kanama": {
                "Kanama Cell": ["Kanama", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Kanzenze": {
                "Kanzenze Cell": ["Kanzenze", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Mudende": {
                "Mudende Cell": ["Mudende", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Nyakiriba": {
                "Nyakiriba Cell": ["Nyakiriba", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Nyamyumba": {
                "Nyamyumba Cell": ["Nyamyumba", "Kigali", "Nyarurama", "Rugarama"],
            },
            "Nyundo": {
                "Nyundo Cell": ["Nyundo", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Rubavu": {
                "Rubavu Cell": ["Rubavu", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Rugerero": {
                "Rugerero Cell": ["Rugerero", "Kabataba", "Rwintare", "Rwampara"],
            },
        },
        "Rusizi": {
            "Bugarama": {
                "Bugarama Cell": ["Bugarama", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Butare": {
                "Butare Cell": ["Butare", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Bweyeye": {
                "Bweyeye Cell": ["Bweyeye", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Gikundamvura": {
                "Gikundamvura Cell": ["Gikundamvura", "Kigali", "Muyange", "Ruhanga"],
            },
            "Gashonga": {
                "Gashonga Cell": ["Gashonga", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Giheke": {
                "Giheke Cell": ["Giheke", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Gihundwe": {
                "Gihundwe Cell": ["Gihundwe", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Gitambi": {
                "Gitambi Cell": ["Gitambi", "Gasharu", "Nyakabungo", "Rwankuba"],
            },
            "Kamembe": {
                "Kamembe Cell": ["Kamembe", "Kabeza", "Muyange", "Ruhanga"],
            },
            "Muganza": {
                "Muganza Cell": ["Muganza", "Kabataba", "Rwintare", "Rwampara"],
            },
            "Mururu": {
                "Mururu Cell": ["Mururu", "Kigali", "Nyabisindu", "Rwintare"],
            },
            "Nkanka": {
                "Nkanka Cell": ["Nkanka", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Nkombo": {
                "Nkombo Cell": ["Nkombo", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Nkungu": {
                "Nkungu Cell": ["Nkungu", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Nyakabuye": {
                "Nyakabuye Cell": ["Nyakabuye", "Gasharu", "Rwintare", "Rwampara"],
            },
            "Nyakarenzo": {
                "Nyakarenzo Cell": ["Nyakarenzo", "Kabeza", "Nyabisindu", "Rwintare"],
            },
            "Nzahaha": {
                "Nzahaha Cell": ["Nzahaha", "Kabataba", "Nyarurama", "Rugarama"],
            },
            "Rwimbogo": {
                "Rwimbogo Cell": ["Rwimbogo", "Kigali", "Nyakabungo", "Rwankuba"],
            },
        },
        "Rutsiro": {
            "Boneza": {
                "Boneza Cell": ["Boneza", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Gihango": {
                "Gihango Cell": ["Gihango", "Kabeza", "Rwintare", "Rwampara"],
            },
            "Kigeyo": {
                "Kigeyo Cell": ["Kigeyo", "Kabataba", "Nyabisindu", "Rwintare"],
            },
            "Kivumu": {
                "Kivumu Cell": ["Kivumu", "Gasharu", "Nyarurama", "Rugarama"],
            },
            "Manihira": {
                "Manihira Cell": ["Manihira", "Kabeza", "Nyakabungo", "Rwankuba"],
            },
            "Mukura": {
                "Mukura Cell": ["Mukura", "Kabataba", "Muyange", "Ruhanga"],
            },
            "Murunda": {
                "Murunda Cell": ["Murunda", "Kigali", "Rwintare", "Rwampara"],
            },
            "Musasa": {
                "Musasa Cell": ["Musasa", "Gasharu", "Nyabisindu", "Rwintare"],
            },
            "Mushubati": {
                "Mushubati Cell": ["Mushubati", "Kabeza", "Nyarurama", "Rugarama"],
            },
            "Mushonyi": {
                "Mushonyi Cell": ["Mushonyi", "Kabataba", "Nyakabungo", "Rwankuba"],
            },
            "Nyabirasi": {
                "Nyabirasi Cell": ["Nyabirasi", "Gasharu", "Muyange", "Ruhanga"],
            },
            "Ruhango": {
                "Ruhango Cell": ["Ruhango", "Kabeza", "Rwintare", "Rwampara"],
            },
        },
    },
};

// Helper functions
export const getProvinces = (): string[] => {
    return Object.keys(RWANDA_LOCATIONS).sort();
};

export const getDistricts = (province: string): string[] => {
    return Object.keys(RWANDA_LOCATIONS[province] || {}).sort();
};

export const getSectors = (province: string, district: string): string[] => {
    return Object.keys(RWANDA_LOCATIONS[province]?.[district] || {}).sort();
};

export const getCells = (province: string, district: string, sector: string): string[] => {
    return Object.keys(RWANDA_LOCATIONS[province]?.[district]?.[sector] || {}).sort();
};

export const getVillages = (province: string, district: string, sector: string, cell: string): string[] => {
    return RWANDA_LOCATIONS[province]?.[district]?.[sector]?.[cell] || [];
};