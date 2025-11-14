/**
 * Data generation utilities for enterprise-grade seeding
 */

// First names pool
const firstNames = [
  'Alex', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Avery', 'Quinn',
  'Sage', 'Cameron', 'Drew', 'Blake', 'Dakota', 'Finley', 'Harper', 'Logan',
  'Noah', 'Emma', 'Olivia', 'Ava', 'Sophia', 'Isabella', 'Mia', 'Charlotte',
  'Amelia', 'Harper', 'Evelyn', 'Abigail', 'Emily', 'Elizabeth', 'Mila',
  'Ella', 'Avery', 'Sofia', 'Camila', 'Aria', 'Scarlett', 'Victoria',
  'Madison', 'Luna', 'Grace', 'Chloe', 'Penelope', 'Layla', 'Riley', 'Zoey',
  'Nora', 'Lily', 'Eleanor', 'Hannah', 'Lillian', 'Addison', 'Aubrey',
  'Ellie', 'Stella', 'Natalie', 'Zoe', 'Leah', 'Hazel', 'Violet', 'Aurora',
  'Savannah', 'Audrey', 'Brooklyn', 'Bella', 'Claire', 'Skylar', 'Lucy',
  'Paisley', 'Everly', 'Anna', 'Caroline', 'Nova', 'Genesis', 'Aaliyah',
  'Kennedy', 'Kinsley', 'Allison', 'Maya', 'Sarah', 'Madelyn', 'Adeline',
  'Alexa', 'Ariana', 'Elena', 'Gabriella', 'Naomi', 'Alice', 'Sadie',
  'Hailey', 'Eva', 'Emilia', 'Autumn', 'Quinn', 'Nevaeh', 'Piper', 'Ruby',
  'Serenity', 'Willow', 'Everleigh', 'Cora', 'Kaylee', 'Lydia', 'Aubree',
  'Arianna', 'Eliana', 'Peyton', 'Melanie', 'Gianna', 'Isabelle', 'Julia',
  'Valentina', 'Clara', 'Vivian', 'Reagan', 'Mackenzie', 'Madeline',
  'James', 'Robert', 'John', 'Michael', 'David', 'William', 'Richard',
  'Joseph', 'Thomas', 'Christopher', 'Charles', 'Daniel', 'Matthew', 'Anthony',
  'Mark', 'Donald', 'Steven', 'Andrew', 'Paul', 'Joshua', 'Kenneth', 'Kevin',
  'Brian', 'George', 'Timothy', 'Ronald', 'Jason', 'Edward', 'Jeffrey',
  'Ryan', 'Jacob', 'Gary', 'Nicholas', 'Eric', 'Jonathan', 'Stephen', 'Larry',
  'Justin', 'Scott', 'Brandon', 'Benjamin', 'Samuel', 'Gregory', 'Alexander',
  'Patrick', 'Frank', 'Raymond', 'Jack', 'Dennis', 'Jerry', 'Tyler', 'Aaron',
  'Jose', 'Henry', 'Adam', 'Douglas', 'Nathan', 'Zachary', 'Kyle', 'Noah',
  'Ethan', 'Jeremy', 'Walter', 'Christian', 'Keith', 'Roger', 'Terry',
  'Austin', 'Sean', 'Gerald', 'Carl', 'Harold', 'Dylan', 'Arthur', 'Lawrence',
  'Jordan', 'Jesse', 'Bryan', 'Billy', 'Bruce', 'Gabriel', 'Joe', 'Logan',
  'Alan', 'Juan', 'Wayne', 'Roy', 'Ralph', 'Randy', 'Eugene', 'Vincent',
  'Russell', 'Louis', 'Philip', 'Bobby', 'Johnny', 'Bradley', 'Philip'
]

// Last names pool
const lastNames = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Wilson', 'Anderson', 'Thomas',
  'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Thompson', 'White', 'Harris',
  'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young', 'Allen',
  'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores', 'Green',
  'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell', 'Carter',
  'Roberts', 'Gomez', 'Phillips', 'Evans', 'Turner', 'Diaz', 'Parker', 'Cruz',
  'Edwards', 'Collins', 'Reyes', 'Stewart', 'Morris', 'Morales', 'Murphy', 'Cook',
  'Rogers', 'Gutierrez', 'Ortiz', 'Morgan', 'Cooper', 'Peterson', 'Bailey', 'Reed',
  'Kelly', 'Howard', 'Ramos', 'Kim', 'Cox', 'Ward', 'Richardson', 'Watson',
  'Brooks', 'Chavez', 'Wood', 'James', 'Bennett', 'Gray', 'Mendoza', 'Ruiz',
  'Hughes', 'Price', 'Alvarez', 'Castillo', 'Sanders', 'Patel', 'Myers', 'Long',
  'Ross', 'Foster', 'Jimenez', 'Powell', 'Jenkins', 'Perry', 'Russell', 'Sullivan',
  'Bell', 'Coleman', 'Butler', 'Henderson', 'Barnes', 'Gonzales', 'Fisher', 'Vasquez',
  'Simmons', 'Romero', 'Jordan', 'Patterson', 'Alexander', 'Hamilton', 'Graham', 'Reynolds',
  'Griffin', 'Wallace', 'Moreno', 'West', 'Cole', 'Hayes', 'Bryant', 'Herrera',
  'Gibson', 'Ellis', 'Tran', 'Medina', 'Aguilar', 'Stevens', 'Murray', 'Ford',
  'Castro', 'Marshall', 'Owens', 'Harrison', 'Fernandez', 'Mcdonald', 'Woods', 'Washington',
  'Kennedy', 'Wells', 'Vargas', 'Henry', 'Chen', 'Freeman', 'Webb', 'Tucker',
  'Guzman', 'Burns', 'Crawford', 'Olson', 'Simpson', 'Porter', 'Hunter', 'Gordon',
  'Mendez', 'Silva', 'Shaw', 'Snyder', 'Mason', 'Dixon', 'Munoz', 'Hunt',
  'Hicks', 'Holmes', 'Palmer', 'Wagner', 'Black', 'Robertson', 'Boyd', 'Rose',
  'Stone', 'Salazar', 'Fox', 'Warren', 'Mills', 'Meyer', 'Rice', 'Schmidt',
  'Garza', 'Daniels', 'Ferguson', 'Nichols', 'Stephens', 'Soto', 'Weaver', 'Ryan',
  'Gardner', 'Payne', 'Grant', 'Dunn', 'Kelley', 'Spencer', 'Hawkins', 'Arnold',
  'Pierce', 'Vazquez', 'Hansen', 'Peters', 'Santos', 'Hart', 'Bradley', 'Knight',
  'Elliott', 'Cunningham', 'Duncan', 'Armstrong', 'Hudson', 'Carroll', 'Lane', 'Riley',
  'Andrews', 'Alvarado', 'Ray', 'Delgado', 'Berry', 'Perkins', 'Hoffman', 'Johnston',
  'Matthews', 'Pena', 'Richards', 'Contreras', 'Willis', 'Carpenter', 'Lawrence', 'Sandoval',
  'Guerrero', 'George', 'Chapman', 'Rios', 'Estrada', 'Ortega', 'Watkins', 'Greene',
  'Nunez', 'Wheeler', 'Valdez', 'Harper', 'Burke', 'Larson', 'Santiago', 'Maldonado',
  'Morrison', 'Franklin', 'Carlson', 'Austin', 'Dominguez', 'Carr', 'Lawson', 'Jacobs',
  'Obrien', 'Lynch', 'Singh', 'Vega', 'Bishop', 'Montgomery', 'Oliver', 'Jensen',
  'Harvey', 'Williamson', 'Gilbert', 'Dean', 'Sims', 'Espinoza', 'Howell', 'Li',
  'Wong', 'Reid', 'Hanson', 'Le', 'Mccoy', 'Garrett', 'Burton', 'Fuller',
  'Wang', 'Weber', 'Welch', 'Rojas', 'Lucas', 'Marquez', 'Fields', 'Park',
  'Yang', 'Little', 'Banks', 'Padilla', 'Day', 'Walsh', 'Bowman', 'Schultz',
  'Luna', 'Fowler', 'Mejia', 'Davidson', 'Acosta', 'Brewer', 'May', 'Holland',
  'Juarez', 'Newman', 'Pearson', 'Curtis', 'Cortez', 'Douglas', 'Schneider', 'Joseph',
  'Barrett', 'Navarro', 'Figueroa', 'Keller', 'Avila', 'Wade', 'Molina', 'Stanley',
  'Hopkins', 'Campos', 'Barnett', 'Bates', 'Chambers', 'Caldwell', 'Beck', 'Lambert',
  'Miranda', 'Byrd', 'Craig', 'Ayala', 'Lowe', 'Frazier', 'Powers', 'Neal',
  'Leonard', 'Gregory', 'Carrillo', 'Sutton', 'Fleming', 'Rhodes', 'Shelton', 'Schwartz'
]

// Locations in Maryland
const locations = [
  'Baltimore', 'Annapolis', 'Columbia', 'Ellicott City', 'Towson', 'Bethesda',
  'Rockville', 'Silver Spring', 'Frederick', 'Gaithersburg', 'Laurel', 'Waldorf',
  'Bowie', 'Hagerstown', 'College Park', 'Greenbelt', 'Hyattsville', 'Germantown',
  'Wheaton', 'Aspen Hill', 'Catonsville', 'Dundalk', 'Glen Burnie', 'Odenton',
  'Parkville', 'Pikesville', 'Randallstown', 'Severn', 'Severna Park', 'Timonium',
  'Westminster', 'Eldersburg', 'Fallston', 'Bel Air', 'Aberdeen', 'Havre de Grace',
  'Ocean City', 'Salisbury', 'Easton', 'Cambridge', 'Leonardtown', 'Prince Frederick'
]

// Service area combinations
const serviceAreas = [
  ['Baltimore', 'Annapolis', 'Columbia'],
  ['Annapolis', 'Baltimore', 'Ellicott City'],
  ['Columbia', 'Ellicott City', 'Laurel'],
  ['Towson', 'Parkville', 'Pikesville'],
  ['Bethesda', 'Rockville', 'Silver Spring'],
  ['Frederick', 'Hagerstown', 'Westminster'],
  ['Gaithersburg', 'Germantown', 'Rockville'],
  ['Baltimore', 'Towson', 'Catonsville'],
  ['Annapolis', 'Severna Park', 'Odenton'],
  ['Columbia', 'Ellicott City', 'Laurel', 'Greenbelt'],
  ['Fallston', 'Bel Air', 'Aberdeen'],
  ['Baltimore', 'Annapolis', 'Columbia', 'Ellicott City']
]

// Review author names
const reviewAuthors = [
  'Sarah', 'Michael', 'Jessica', 'David', 'Jennifer', 'Christopher', 'Amanda', 'Matthew',
  'Melissa', 'Daniel', 'Michelle', 'Andrew', 'Stephanie', 'Joshua', 'Nicole', 'Ryan',
  'Emily', 'Justin', 'Elizabeth', 'Brandon', 'Ashley', 'Jonathan', 'Samantha', 'Nathan',
  'Megan', 'Kevin', 'Rachel', 'Thomas', 'Lauren', 'Joseph', 'Amber', 'Jason',
  'Brittany', 'Eric', 'Danielle', 'Brian', 'Kimberly', 'Steven', 'Lisa', 'Timothy',
  'Nancy', 'Kenneth', 'Karen', 'Paul', 'Betty', 'Mark', 'Helen', 'George',
  'Sandra', 'Edward', 'Donna', 'Ronald', 'Carol', 'Anthony', 'Ruth', 'Charles',
  'Sharon', 'Jason', 'Michelle', 'Jeffrey', 'Laura', 'Ryan', 'Sarah', 'Jacob',
  'Kimberly', 'Gary', 'Deborah', 'Nicholas', 'Sharon', 'Eric', 'Emma', 'Joshua',
  'Olivia', 'Tyler', 'Sophia', 'James', 'Isabella', 'John', 'Mia', 'William',
  'Charlotte', 'Alexander', 'Amelia', 'Michael', 'Harper', 'Daniel', 'Evelyn', 'Matthew'
]

// Review locations
const reviewLocations = [
  'Baltimore, MD', 'Annapolis, MD', 'Columbia, MD', 'Ellicott City, MD', 'Towson, MD',
  'Bethesda, MD', 'Rockville, MD', 'Silver Spring, MD', 'Frederick, MD', 'Gaithersburg, MD',
  'Laurel, MD', 'Waldorf, MD', 'Bowie, MD', 'Hagerstown, MD', 'College Park, MD',
  'Greenbelt, MD', 'Hyattsville, MD', 'Germantown, MD', 'Wheaton, MD', 'Catonsville, MD',
  'Dundalk, MD', 'Glen Burnie, MD', 'Odenton, MD', 'Parkville, MD', 'Pikesville, MD',
  'Randallstown, MD', 'Severn, MD', 'Severna Park, MD', 'Timonium, MD', 'Westminster, MD',
  'Eldersburg, MD', 'Fallston, MD', 'Bel Air, MD', 'Aberdeen, MD', 'Havre de Grace, MD'
]

// Avatar image IDs for diverse portraits
const avatarImageIds = [
  '1494790108377-be9c29b29330', '1438761681033-6461ffad8d80', '1472099645785-5658abf4ff4e',
  '1507003211169-0a1dd7228f2d', '1500648767791-00dcc994a43e', '1506794778202-cad84cf45f1d',
  '1517841905240-472988babdf9', '1507101105822-7472b28e22ac', '1519085360753-af0119f7cbe7',
  '1508214751196-bcfd4ca60f41', '1517322048678-97b0ad8b03c3', '1506905925346-21bda4d32df4',
  '1507003211169-0a1dd7228f2d', '1506794778202-cad84cf45f1d', '1517841905240-472988babdf9',
  '1507101105822-7472b28e22ac', '1519085360753-af0119f7cbe7', '1508214751196-bcfd4ca60f41',
  '1517322048678-97b0ad8b03c3', '1506905925346-21bda4d32df4', '1492562080023-4713cd94fd14',
  '1500648767791-00dcc994a43e', '1517841905240-472988babdf9', '1507101105822-7472b28e22ac'
]

/**
 * Get random item from array
 */
export function getRandomItem<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)]
}

/**
 * Get random items from array
 */
export function getRandomItems<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random())
  return shuffled.slice(0, Math.min(count, array.length))
}

/**
 * Get random number between min and max (inclusive)
 */
export function getRandomNumber(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

/**
 * Get random float between min and max
 */
export function getRandomFloat(min: number, max: number, decimals: number = 2): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals))
}

/**
 * Generate realistic host name
 */
export function generateHostName(): string {
  const firstName = getRandomItem(firstNames)
  const lastName = getRandomItem(lastNames)
  return `${firstName} ${lastName}`
}

/**
 * Generate realistic service name based on category and host
 */
export function generateServiceName(category: string, hostName: string): string {
  const firstName = hostName.split(' ')[0]
  const templates: Record<string, string[]> = {
    photography: [
      `${category} by ${firstName}`,
      `${firstName}'s ${category} Services`,
      `Professional ${category} with ${firstName}`,
      `${firstName} ${category}`,
      `Event ${category} by ${firstName}`,
      `${category} Sessions with ${firstName}`,
      `${firstName}'s ${category} Studio`,
      `Premium ${category} by ${firstName}`,
      `${firstName} ${category} Experience`,
      `Elite ${category} Services by ${firstName}`
    ],
    chefs: [
      `Private Chef Experience with ${firstName}`,
      `${firstName}'s Culinary Services`,
      `Gourmet Cooking with ${firstName}`,
      `${firstName} Chef Services`,
      `Fine Dining by ${firstName}`,
      `${firstName}'s Kitchen`,
      `Culinary Experience with ${firstName}`,
      `Chef ${firstName} Services`,
      `${firstName}'s Private Dining`,
      `Professional Cooking with ${firstName}`
    ],
    massage: [
      `Therapeutic Massage with ${firstName}`,
      `${firstName}'s Massage Therapy`,
      `Relaxation Massage by ${firstName}`,
      `${firstName} Massage Services`,
      `Professional Massage with ${firstName}`,
      `${firstName}'s Wellness Massage`,
      `Spa Massage by ${firstName}`,
      `${firstName} Massage Therapy`,
      `Healing Touch by ${firstName}`,
      `${firstName}'s Therapeutic Massage`
    ],
    training: [
      `Personal Training with ${firstName}`,
      `${firstName}'s Fitness Training`,
      `Fitness Coaching by ${firstName}`,
      `${firstName} Training Services`,
      `Professional Training with ${firstName}`,
      `${firstName}'s Workout Sessions`,
      `Fitness Training by ${firstName}`,
      `${firstName} Personal Training`,
      `Strength Training with ${firstName}`,
      `${firstName}'s Fitness Coaching`
    ],
    makeup: [
      `Professional Makeup with ${firstName}`,
      `${firstName}'s Makeup Services`,
      `Beauty Makeup by ${firstName}`,
      `${firstName} Makeup Artist`,
      `Bridal Makeup with ${firstName}`,
      `${firstName}'s Beauty Services`,
      `Makeup Artistry by ${firstName}`,
      `${firstName} Makeup Studio`,
      `Glamour Makeup with ${firstName}`,
      `${firstName}'s Professional Makeup`
    ],
    'spa-treatments': [
      `Spa Treatments with ${firstName}`,
      `${firstName}'s Spa Services`,
      `Wellness Spa by ${firstName}`,
      `${firstName} Spa Treatments`,
      `Relaxation Spa with ${firstName}`,
      `${firstName}'s Wellness Services`,
      `Spa Experience by ${firstName}`,
      `${firstName} Spa Therapy`,
      `Luxury Spa with ${firstName}`,
      `${firstName}'s Spa Retreat`
    ],
    catering: [
      `Catering Services by ${firstName}`,
      `${firstName}'s Catering`,
      `Event Catering with ${firstName}`,
      `${firstName} Catering Services`,
      `Professional Catering by ${firstName}`,
      `${firstName}'s Event Catering`,
      `Catering Solutions with ${firstName}`,
      `${firstName} Catering Company`,
      `Gourmet Catering by ${firstName}`,
      `${firstName}'s Catering Services`
    ]
  }

  const categoryTemplates = templates[category.toLowerCase()] || templates.photography
  return getRandomItem(categoryTemplates)
}

/**
 * Generate location
 */
export function generateLocation(): string {
  return getRandomItem(locations)
}

/**
 * Generate service areas
 */
export function generateServiceAreas(): string[] {
  return getRandomItem(serviceAreas)
}

/**
 * Generate avatar URL
 */
export function generateAvatarUrl(): string {
  // Use UI Avatars for reliable placeholder avatars
  // Format: https://ui-avatars.com/api/?name={name}&size={size}&background={bg}&color={color}
  const names = ['John', 'Jane', 'Bob', 'Alice', 'Charlie', 'Diana', 'Eve', 'Frank']
  const name = getRandomItem(names)
  const backgrounds = ['random', '0d8abc', '1abc9c', '2ecc71', '3498db', '9b59b6', 'e74c3c', 'f39c12']
  const background = getRandomItem(backgrounds)
  return `https://ui-avatars.com/api/?name=${name}&size=200&background=${background}&color=fff&bold=true`
}

/**
 * Generate review author
 */
export function generateReviewAuthor(): string {
  return getRandomItem(reviewAuthors)
}

/**
 * Generate review location
 */
export function generateReviewLocation(): string {
  return getRandomItem(reviewLocations)
}

/**
 * Generate review author avatar
 */
export function generateReviewAuthorAvatar(): string {
  // Use UI Avatars for reliable placeholder avatars
  const names = ['John', 'Jane', 'Bob', 'Alice', 'Charlie', 'Diana', 'Eve', 'Frank']
  const name = getRandomItem(names)
  const backgrounds = ['random', '0d8abc', '1abc9c', '2ecc71', '3498db', '9b59b6', 'e74c3c', 'f39c12']
  const background = getRandomItem(backgrounds)
  return `https://ui-avatars.com/api/?name=${name}&size=200&background=${background}&color=fff&bold=true`
}

/**
 * Generate date string (months ago)
 */
export function generateDateString(monthsAgo: number): string {
  const date = new Date()
  date.setMonth(date.getMonth() - monthsAgo)
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return `${months[date.getMonth()]} ${date.getFullYear()}`
}

/**
 * Generate rating (weighted toward higher ratings)
 */
export function generateRating(): number {
  const rand = Math.random()
  if (rand < 0.60) return getRandomFloat(4.5, 5.0, 1) // 60% are 4.5-5.0
  if (rand < 0.85) return getRandomFloat(4.0, 4.5, 1) // 25% are 4.0-4.5
  if (rand < 0.95) return getRandomFloat(3.0, 4.0, 1) // 10% are 3.0-4.0
  return getRandomFloat(1.0, 3.0, 1) // 5% are 1.0-3.0
}

/**
 * Generate review count based on rating
 */
export function generateReviewCount(rating?: number): number {
  if (!rating) {
    // 10% have 0 reviews
    if (Math.random() < 0.10) return 0
    // 20% have 1-5 reviews
    if (Math.random() < 0.20) return getRandomNumber(1, 5)
    // 30% have 6-15 reviews
    if (Math.random() < 0.30) return getRandomNumber(6, 15)
    // 25% have 16-30 reviews
    if (Math.random() < 0.25) return getRandomNumber(16, 30)
    // 10% have 31-50 reviews
    if (Math.random() < 0.10) return getRandomNumber(31, 50)
    // 5% have 50+ reviews
    return getRandomNumber(51, 100)
  }

  // Higher ratings tend to have more reviews
  if (rating >= 4.5) {
    return getRandomNumber(20, 100)
  } else if (rating >= 4.0) {
    return getRandomNumber(10, 50)
  } else if (rating >= 3.0) {
    return getRandomNumber(5, 30)
  } else {
    return getRandomNumber(1, 15)
  }
}

/**
 * Generate availability status
 */
export function generateAvailability(): 'available' | 'limited' | 'unavailable' {
  const rand = Math.random()
  if (rand < 0.85) return 'available' // 85% available
  if (rand < 0.95) return 'limited' // 10% limited
  return 'unavailable' // 5% unavailable
}

/**
 * Generate cancellation policy type
 */
export function generateCancellationPolicyType(): 'free' | 'moderate' | 'strict' | 'custom' {
  const rand = Math.random()
  if (rand < 0.40) return 'free' // 40% free
  if (rand < 0.70) return 'moderate' // 30% moderate
  if (rand < 0.90) return 'strict' // 20% strict
  return 'custom' // 10% custom
}

/**
 * Generate package count
 */
export function generatePackageCount(): number {
  const rand = Math.random()
  if (rand < 0.20) return 1 // 20% have 1 package
  if (rand < 0.50) return 2 // 30% have 2 packages
  if (rand < 0.80) return 3 // 30% have 3 packages
  if (rand < 0.95) return 4 // 15% have 4 packages
  return 5 // 5% have 5 packages
}

/**
 * Generate portfolio image count
 */
export function generatePortfolioImageCount(): number {
  const rand = Math.random()
  if (rand < 0.10) return 3 // 10% have 3 images
  if (rand < 0.30) return 4 // 20% have 4 images
  if (rand < 0.60) return 5 // 30% have 5 images
  if (rand < 0.80) return 6 // 20% have 6 images
  if (rand < 0.95) return 7 // 15% have 7 images
  return getRandomNumber(8, 10) // 5% have 8-10 images
}

/**
 * Generate qualification count
 */
export function generateQualificationCount(): number {
  const rand = Math.random()
  if (rand < 0.10) return 0 // 10% have no qualifications
  if (rand < 0.40) return 1 // 30% have 1 qualification
  if (rand < 0.70) return 2 // 30% have 2 qualifications
  if (rand < 0.90) return 3 // 20% have 3 qualifications
  return getRandomNumber(4, 5) // 10% have 4-5 qualifications
}

/**
 * Parse customer name into first and last name
 * Handles various name formats: "John Smith", "John", "Mary-Jane Watson", "O'Brien"
 */
export function parseCustomerName(authorName: string): { firstName: string; lastName: string } {
  const parts = authorName.trim().split(/\s+/)
  
  if (parts.length === 0) {
    return { firstName: 'Unknown', lastName: 'Customer' }
  }
  
  if (parts.length === 1) {
    // Single name - use as first name, generate last name
    return { firstName: parts[0], lastName: getRandomItem(lastNames) }
  }
  
  // Multiple parts - first is first name, last is last name
  const firstName = parts[0]
  const lastName = parts.slice(1).join(' ') // Handle multi-word last names
  
  return { firstName, lastName }
}

/**
 * Generate customer email from first and last name
 * Pattern: firstname.lastname@bookngo.social
 * Handles duplicates by appending number suffix
 */
export function generateCustomerEmail(firstName: string, lastName: string, existingEmails: Set<string> = new Set()): string {
  // Convert to lowercase and remove special characters
  const cleanFirstName = firstName.toLowerCase().replace(/[^a-z0-9]/g, '')
  const cleanLastName = lastName.toLowerCase().replace(/[^a-z0-9]/g, '')
  
  // Generate base email
  let email = `${cleanFirstName}.${cleanLastName}@bookngo.social`
  
  // Handle duplicates
  if (existingEmails.has(email)) {
    let counter = 2
    while (existingEmails.has(email)) {
      email = `${cleanFirstName}.${cleanLastName}${counter}@bookngo.social`
      counter++
    }
  }
  
  // Add to existing emails set
  existingEmails.add(email)
  
  return email
}

