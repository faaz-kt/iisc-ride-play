// Short and long names of places, by the building's key in src/data.js, for the maps and the search box.
// names on the small round map (by the building's key); '' = no name there. Everything else uses its own name.
export const TINY = { 'Main Building': 'Main Building', OPB: 'OPB', Library: 'Library', Kabini: 'Kabini', 'Girls hostel': 'Girls hostel', 'Mess C, D': 'C, D mess', 'BPCL hostel': 'BPCL',
  'UG office': 'UG office', 'UG labs': 'UG labs', 'New UG complex site': 'New UG complex', 'NMR centre': 'NMR', 'Student Council Office': 'Council', x8: 'TMC',
  'Admin offices, CSSP, Choksi Hall': '', 'Lecture Hall Complex, GATE office, CCE': '', 'Archives and Publication Cell': 'Archives',
  'New Hostel Complex - Block 1': 'New hostel 1', 'New Hostel Complex - Block 2': 'New hostel 2', 'Department of Materials Engineering': 'Materials', 'Instrumentation and Applied Physics': 'IAP',
  'Supercomputer Education and Research Centre': 'SERC', 'Chemical Engineering': 'Chem Eng', 'Interdisciplinary Centre for Water Research': 'ICWaR', 'Molecular Biophysics': 'MBU',
  'Department of Mathematics': 'Maths', 'Department of Electrical Communication Engineering': 'ECE', 'Centre for Neuroscience': 'Neuro', 'Soil Mechanics Laboratory': 'Soil lab',
  'Materials Research Center': 'MRC', 'Solid State and Structural Chemistry Unit': 'SSCU', 'Civil Engineering': 'Civil', 'Combustion, Gasification and Propulsion Laboratory': 'Combustion lab',
  'Mechanical Engineering': 'Mech', 'Centre for Earth Sciences': 'Earth Sci', 'Old Center for Ecological Sciences Building': 'Old CES', 'Primate Research Laboratory': 'Primate lab',
  'Centenary Visitors House': 'Visitors House', 'JNC Guest House': 'JNC', 'Signal Processing Lab, ECE': 'Signals', 'Low Speed Aerodynamics Lab': 'Low speed lab',
  'Turbulent Shear Flow Physics and Engineering Laboratory': 'Turbulence lab', 'Department of Aerospace Engineering': 'Aerospace', 'Interdisciplinary Centre for Energy Research': 'ICER',
  'Centre for Product Design and Manufacturing (CPDM)': 'CPDM', 'Centre for Nano Science and Engineering': 'CeNSE', 'Division of Biological Sciences': 'Biology',
  'Laboratory for Hypersonic and Shock Wave Research': 'Hypersonics', 'Centre for High Energy Physics': 'CHEP', 'Department of Physics': 'Physics',
  'Centre for Infectious Disease and Biosafety Lab': 'Infectious Disease', 'Organic Chemistry': 'Organic Chem', 'Advanced Facility for Microscopy and Microanalysis': 'AFMM',
  'Microelectronics And Photonics Lab-Department of Electrical Communication Engineering': 'Microelectronics', 'Inorganic and Physical Chemistry': 'IPC', 'Vaayu Vihar Canteen': 'Vaayu Vihar',
  'Computer Science and Automation': 'CSA', 'Electrical Engineering': 'EE', 'A V Rama Rao Auditorium': 'Chem Sciences', 'Department of Electronic Systems Engineering': 'DESE',
  'Centre for Atmospheric and Oceanic Sciences': 'CAOS', 'Main Guest House': 'Guest House' };
// names on the full map, where there is more room
export const LONG = { Library: 'Library', 'UG office': 'UG office', OPB: 'OPB', 'New UG complex site': 'New UG complex', 'Centre for Nano Science and Engineering': 'CeNSE (nano science)',
  'Interdisciplinary Centre for Water Research': 'Water Research (ICWaR)', 'Interdisciplinary Centre for Energy Research': 'Energy Research (ICER)', 'Department of Electrical Communication Engineering': 'Electrical Communication (ECE)',
  'Supercomputer Education and Research Centre': 'Supercomputers (SERC)', 'Department of Electronic Systems Engineering': 'Electronic Systems (DESE)', 'Laboratory for Hypersonic and Shock Wave Research': 'Hypersonics Lab',
  'Centre for Atmospheric and Oceanic Sciences': 'Atmosphere and Oceans (CAOS)', 'Centre for High Energy Physics': 'High Energy Physics', 'Advanced Facility for Microscopy and Microanalysis': 'Microscopy (AFMM)',
  'Microelectronics And Photonics Lab-Department of Electrical Communication Engineering': 'Microelectronics Lab', 'Turbulent Shear Flow Physics and Engineering Laboratory': 'Turbulence Lab',
  'Combustion, Gasification and Propulsion Laboratory': 'Combustion Lab', 'Centre for Infectious Disease and Biosafety Lab': 'Infectious Disease', 'Solid State and Structural Chemistry Unit': 'Solid State Chemistry',
  'Centre for Product Design and Manufacturing (CPDM)': 'Design and Manufacturing (CPDM)', 'Old Center for Ecological Sciences Building': 'Old Ecological Sciences' };
// more words the search box knows a place by
export const WORDS = { 'Main Building': 'faculty hall clock tower', OPB: 'opb physics classrooms lecture halls', Library: 'books reading study', Nesara: 'restaurant food eat breakfast lunch dinner', Kabini: 'food tea coffee eat',
  'Sarvam Complex': 'food eat juice snacks dinner shops', 'Mess C, D': 'food eat dining', 'Vaayu Vihar Canteen': 'food tea eat', 'UG office': 'undergraduate office', 'UG labs': 'undergraduate physics chemistry biology labs',
  x8: 'tmc club games sports', 'Faculty Club': 'games', 'Health centre': 'doctor hospital clinic medical emergency medicine', 'Canara Bank': 'atm money', 'bldg -51,184': 'sbi atm money', 'Girls hostel': 'ngh', 'New Boys Hostel': 'nbh',
  'Supercomputer Education and Research Centre': 'serc cds computational data sciences computers', 'Centre for Nano Science and Engineering': 'nanoscience clean room chips', 'Department of Electrical Communication Engineering': 'wireless signals telecom',
  'Division of Biological Sciences': 'biology biochemistry microbiology ecology', 'Inorganic and Physical Chemistry': 'ipc chemistry', 'A V Rama Rao Auditorium': 'chemistry ipc organic av rama rao', 'Centre for Product Design and Manufacturing (CPDM)': 'workshop',
  'Archives and Publication Cell': 'archives publication cell connect history', 'Admin offices, CSSP, Choksi Hall': 'choksi hall', 'Lecture Hall Complex, GATE office, CCE': 'lhc gate cce', 'Centenary Visitors House': 'cvh guest house stay rooms',
  'Main Guest House': 'mgh stay rooms', 'Little Elly': 'school children', 'Pre-primary school (approx)': 'children', 'Shubhodaya Child Care Centre (approx)': 'creche children', 'Janata Bazaar': 'shop shopping market groceries', 'bldg 84,276': 'purchase stores',
  'Tata statue': 'jn tata founder memorial', 'Student Council Office': 'sc student council', 'Department of Aerospace Engineering': 'aero aircraft planes', 'Laboratory for Hypersonic and Shock Wave Research': 'shock tunnel',
  'Department of Mathematics': 'math', 'Instrumentation and Applied Physics': 'sensors', 'Department of Physics': 'astronomy astrophysics jap', 'Centre for Infectious Disease and Biosafety Lab': 'cidr', 'Tennis Court': 'sports', 'bldg -52,161': 'sports' };
