/**
 * Realistic description templates for services
 */

import { getRandomItem, getRandomNumber } from './data-generators'

// Description templates by category
const descriptionTemplates: Record<string, {
  full: string[]
  short: string[]
}> = {
  photography: {
    full: [
      'I create stories with light and shadow, focusing on capturing the most precious moments of your life. With over {years} years of experience in {category}, I specialize in {specialty}. My approach combines technical excellence with artistic vision to deliver images that tell your unique story.',
      'Professional {category} services tailored to your needs. I bring {years} years of experience and a passion for capturing life\'s beautiful moments. Whether it\'s a wedding, portrait session, or special event, I work closely with you to create stunning images that you\'ll treasure forever.',
      'Welcome to my {category} services! I\'m {name}, and I\'ve been capturing life\'s most important moments for over {years} years. My style combines {style} with {technique} to create timeless images. I serve {location} and surrounding areas, bringing professional photography to your doorstep.',
      'Looking for exceptional {category} services? With {years} years of experience, I specialize in {specialty} and have captured thousands of beautiful moments. My work has been featured in {publications}, and I\'m committed to delivering images that exceed your expectations.',
      'Professional {category} with a personal touch. I\'ve been serving {location} and the surrounding area for {years} years, specializing in {specialty}. My approach is {approach}, ensuring that every session is relaxed, enjoyable, and results in stunning images you\'ll love.'
    ],
    short: [
      'Professional {category} services with {years} years of experience. Specializing in {specialty}.',
      'Capture your special moments with professional {category} services. Serving {location} and surrounding areas.',
      'Experienced {category} photographer specializing in {specialty}. Creating timeless images for over {years} years.',
      'Professional {category} services tailored to your needs. {years} years of experience in {specialty}.',
      'Stunning {category} services by experienced photographer. Specializing in {specialty} in {location}.'
    ]
  },
  chefs: {
    full: [
      'Private chef services bringing gourmet dining to your home. With {years} years of culinary experience, I specialize in {cuisine} cuisine and create custom menus tailored to your preferences. From intimate dinners to large gatherings, I provide exceptional culinary experiences that will delight your guests.',
      'Welcome to my private chef services! I\'m a professionally trained chef with {years} years of experience in {cuisine} cuisine. I create personalized menus using the finest ingredients, ensuring every meal is a memorable experience. Whether it\'s a romantic dinner for two or a celebration for {max_guests} guests, I\'ll make it special.',
      'Professional private chef services in {location}. With {years} years of experience, I specialize in {cuisine} cuisine and have cooked for {experience}. My approach combines {style} techniques with {ingredient} ingredients to create dishes that are both beautiful and delicious.',
      'Looking for an exceptional dining experience? I\'m a private chef with {years} years of experience, specializing in {cuisine} cuisine. I create custom menus based on your preferences and dietary requirements, using locally sourced ingredients whenever possible. From intimate dinners to large events, I bring fine dining to your home.',
      'Private chef services offering personalized culinary experiences. With {years} years of experience in {cuisine} cuisine, I create custom menus that reflect your tastes and preferences. I work closely with you to plan every detail, from menu selection to presentation, ensuring a memorable dining experience.'
    ],
    short: [
      'Private chef services specializing in {cuisine} cuisine. {years} years of experience creating memorable dining experiences.',
      'Professional private chef serving {location}. Custom menus tailored to your preferences. {years} years of experience.',
      'Private chef services with {years} years of experience. Specializing in {cuisine} cuisine and custom menus.',
      'Experienced private chef creating personalized culinary experiences. {years} years in {cuisine} cuisine.',
      'Professional private chef services in {location}. {years} years of experience in {cuisine} cuisine.'
    ]
  },
  massage: {
    full: [
      'Therapeutic massage services designed to relieve stress, reduce tension, and promote overall wellness. With {years} years of experience, I specialize in {technique} massage and work with clients to address their specific needs. Whether you\'re dealing with chronic pain, stress, or just need to relax, I\'m here to help.',
      'Professional massage therapy services in {location}. I\'m a licensed massage therapist with {years} years of experience, specializing in {technique} massage. My approach combines {style} techniques to provide a personalized experience that addresses your unique needs. I create a relaxing, peaceful environment where you can unwind and rejuvenate.',
      'Welcome to my massage therapy practice! With {years} years of experience, I offer a range of massage techniques including {technique}. I work with clients to understand their needs and create a customized treatment plan. Whether you\'re looking for relaxation, pain relief, or stress reduction, I\'m here to help you achieve your wellness goals.',
      'Therapeutic massage services tailored to your needs. With {years} years of experience, I specialize in {technique} massage and have helped hundreds of clients find relief from pain and stress. I use {technique} techniques and {product} products to create a relaxing, healing experience.',
      'Professional massage therapy in {location}. I\'m a licensed therapist with {years} years of experience, offering {technique} massage services. My approach focuses on {focus}, ensuring that each session addresses your specific needs. I create a peaceful, comfortable environment where you can relax and heal.'
    ],
    short: [
      'Therapeutic massage services with {years} years of experience. Specializing in {technique} massage.',
      'Professional massage therapy in {location}. {years} years of experience in {technique} massage.',
      'Licensed massage therapist with {years} years of experience. Specializing in {technique} massage.',
      'Therapeutic massage services tailored to your needs. {years} years of experience in {technique}.',
      'Professional massage therapy in {location}. {years} years of experience specializing in {technique}.'
    ]
  },
  training: {
    full: [
      'Personal training services designed to help you achieve your fitness goals. With {years} years of experience, I specialize in {specialty} training and work with clients of all fitness levels. Whether you\'re looking to lose weight, build muscle, or improve your overall health, I\'ll create a personalized program that fits your needs.',
      'Welcome to my personal training services! I\'m a certified fitness trainer with {years} years of experience, specializing in {specialty}. I work with clients to create customized workout plans that are both effective and enjoyable. From beginners to advanced athletes, I\'ll help you reach your fitness goals.',
      'Professional personal training in {location}. With {years} years of experience, I offer {specialty} training services tailored to your needs. My approach combines {technique} with {method} to create workouts that are challenging, fun, and effective. I provide guidance, motivation, and support to help you succeed.',
      'Personal training services with {years} years of experience. I specialize in {specialty} and have helped hundreds of clients achieve their fitness goals. Whether you\'re training for a specific event or just want to get in better shape, I\'ll create a program that works for you. I offer both one-on-one and group training sessions.',
      'Certified personal trainer offering personalized fitness programs. With {years} years of experience, I specialize in {specialty} training and work with clients to create customized workout plans. My approach focuses on {focus}, ensuring that you see results while having fun and staying motivated.'
    ],
    short: [
      'Personal training services with {years} years of experience. Specializing in {specialty} training.',
      'Certified fitness trainer in {location}. {years} years of experience in {specialty} training.',
      'Personal training services tailored to your goals. {years} years of experience in {specialty}.',
      'Professional personal trainer with {years} years of experience. Specializing in {specialty}.',
      'Personal training services in {location}. {years} years of experience in {specialty} training.'
    ]
  },
  makeup: {
    full: [
      'Professional makeup services for all occasions. With {years} years of experience, I specialize in {specialty} makeup and have worked with hundreds of clients for weddings, events, and special occasions. My approach combines {technique} with {style} to create looks that enhance your natural beauty.',
      'Welcome to my makeup artistry services! I\'m a professional makeup artist with {years} years of experience, specializing in {specialty}. I work with clients to create looks that reflect their personal style and make them feel confident and beautiful. Whether it\'s a wedding, photoshoot, or special event, I\'ll make you look amazing.',
      'Professional makeup services in {location}. With {years} years of experience, I offer {specialty} makeup services for all occasions. My approach combines {technique} with {product} products to create stunning looks that last all day. I work closely with clients to understand their vision and bring it to life.',
      'Looking for professional makeup services? With {years} years of experience, I specialize in {specialty} makeup and have worked on {experience}. I use {product} products and {technique} techniques to create looks that are both beautiful and long-lasting. Whether you\'re getting married or attending a special event, I\'ll make you look your best.',
      'Professional makeup artist offering personalized beauty services. With {years} years of experience, I specialize in {specialty} and work with clients to create looks that enhance their natural features. My approach focuses on {focus}, ensuring that you look and feel amazing for your special occasion.'
    ],
    short: [
      'Professional makeup services with {years} years of experience. Specializing in {specialty} makeup.',
      'Makeup artist in {location}. {years} years of experience in {specialty} makeup services.',
      'Professional makeup services for all occasions. {years} years of experience in {specialty}.',
      'Experienced makeup artist with {years} years of experience. Specializing in {specialty} makeup.',
      'Professional makeup services in {location}. {years} years of experience in {specialty} makeup.'
    ]
  },
  'spa-treatments': {
    full: [
      'Spa treatment services designed to relax, rejuvenate, and restore. With {years} years of experience, I offer a range of spa treatments including {treatment}. My approach combines {technique} with {product} products to create a luxurious, relaxing experience that will leave you feeling refreshed and renewed.',
      'Welcome to my spa services! I\'m a licensed esthetician with {years} years of experience, specializing in {treatment} treatments. I create a peaceful, serene environment where you can unwind and escape from the stresses of daily life. Whether you\'re looking for a facial, body treatment, or full spa day, I\'m here to help you relax and rejuvenate.',
      'Professional spa services in {location}. With {years} years of experience, I offer {treatment} treatments tailored to your needs. My approach combines {technique} with {product} products to create a luxurious experience that addresses your specific concerns. I work with clients to create a personalized treatment plan that leaves you feeling refreshed and renewed.',
      'Spa treatment services with {years} years of experience. I specialize in {treatment} and have helped hundreds of clients find relaxation and renewal. My approach focuses on {focus}, ensuring that each treatment addresses your specific needs. I use {product} products and {technique} techniques to create a truly luxurious experience.',
      'Licensed esthetician offering professional spa services. With {years} years of experience, I specialize in {treatment} treatments and work with clients to create personalized experiences. My approach combines {technique} with {product} products to create a relaxing, rejuvenating experience that will leave you feeling refreshed and renewed.'
    ],
    short: [
      'Spa treatment services with {years} years of experience. Specializing in {treatment} treatments.',
      'Professional spa services in {location}. {years} years of experience in {treatment} treatments.',
      'Spa services tailored to your needs. {years} years of experience in {treatment} treatments.',
      'Licensed esthetician with {years} years of experience. Specializing in {treatment} treatments.',
      'Professional spa services in {location}. {years} years of experience in {treatment} treatments.'
    ]
  },
  catering: {
    full: [
      'Professional catering services for all occasions. With {years} years of experience, I specialize in {cuisine} cuisine and have catered events ranging from intimate dinners to large gatherings. My approach combines {style} with {ingredient} ingredients to create menus that are both delicious and visually stunning.',
      'Welcome to my catering services! I\'m a professional caterer with {years} years of experience, specializing in {cuisine} cuisine. I work with clients to create custom menus that reflect their tastes and preferences. Whether it\'s a wedding, corporate event, or private party, I\'ll make sure your event is a success.',
      'Professional catering services in {location}. With {years} years of experience, I offer {cuisine} catering for all occasions. My approach combines {technique} with {ingredient} ingredients to create dishes that are both beautiful and delicious. I work closely with clients to plan every detail, from menu selection to presentation.',
      'Looking for exceptional catering services? With {years} years of experience, I specialize in {cuisine} cuisine and have catered {experience}. I create custom menus based on your preferences and dietary requirements, using locally sourced ingredients whenever possible. From appetizers to desserts, I\'ll make sure your event is memorable.',
      'Professional caterer offering personalized catering services. With {years} years of experience, I specialize in {cuisine} cuisine and work with clients to create custom menus. My approach focuses on {focus}, ensuring that every dish is both delicious and beautifully presented. I handle everything from menu planning to setup and cleanup.'
    ],
    short: [
      'Professional catering services with {years} years of experience. Specializing in {cuisine} cuisine.',
      'Catering services in {location}. {years} years of experience in {cuisine} catering.',
      'Professional catering for all occasions. {years} years of experience in {cuisine} cuisine.',
      'Experienced caterer with {years} years of experience. Specializing in {cuisine} catering.',
      'Professional catering services in {location}. {years} years of experience in {cuisine} cuisine.'
    ]
  }
}

// Specialties by category
const specialties: Record<string, string[]> = {
  photography: [
    'wedding photography', 'portrait photography', 'event photography', 'family photography',
    'corporate photography', 'lifestyle photography', 'commercial photography', 'real estate photography',
    'fashion photography', 'food photography', 'drone photography', 'boudoir photography'
  ],
  chefs: [
    'Italian cuisine', 'French cuisine', 'Asian cuisine', 'Mediterranean cuisine', 'American cuisine',
    'Mexican cuisine', 'Indian cuisine', 'seafood', 'vegetarian cuisine', 'vegan cuisine',
    'farm-to-table', 'fusion cuisine', 'BBQ', 'desserts', 'pastry'
  ],
  massage: [
    'Swedish massage', 'deep tissue massage', 'sports massage', 'prenatal massage', 'therapeutic massage',
    'hot stone massage', 'aromatherapy massage', 'reflexology', 'Thai massage', 'shiatsu massage'
  ],
  training: [
    'weight loss', 'muscle building', 'cardio training', 'strength training', 'functional training',
    'yoga', 'pilates', 'crossfit', 'sports conditioning', 'rehabilitation', 'senior fitness',
    'athletic performance', 'flexibility training', 'endurance training'
  ],
  makeup: [
    'bridal makeup', 'editorial makeup', 'special effects makeup', 'airbrush makeup', 'natural makeup',
    'glamour makeup', 'photography makeup', 'event makeup', 'theatrical makeup', 'beauty makeup'
  ],
  'spa-treatments': [
    'facials', 'body treatments', 'waxing', 'manicures', 'pedicures', 'massage therapy',
    'aromatherapy', 'hydrotherapy', 'exfoliation treatments', 'anti-aging treatments', 'detox treatments'
  ],
  catering: [
    'wedding catering', 'corporate catering', 'event catering', 'party catering', 'buffet catering',
    'plated meals', 'cocktail parties', 'brunch catering', 'holiday catering', 'specialty catering'
  ]
}

// Styles and techniques
const styles: Record<string, string[]> = {
  photography: ['documentary style', 'editorial style', 'fine art style', 'natural light', 'studio lighting'],
  chefs: ['classical techniques', 'modern techniques', 'fusion techniques', 'traditional methods', 'innovative approaches'],
  massage: ['gentle pressure', 'firm pressure', 'deep pressure', 'flowing strokes', 'targeted techniques'],
  training: ['high-intensity', 'low-impact', 'functional movement', 'strength-based', 'cardio-focused'],
  makeup: ['natural looks', 'glamorous looks', 'editorial looks', 'classic styles', 'trendy styles'],
  'spa-treatments': ['relaxing', 'therapeutic', 'rejuvenating', 'detoxifying', 'hydrating'],
  catering: ['elegant presentation', 'rustic style', 'modern plating', 'traditional service', 'buffet style']
}

// Products and ingredients
const products: Record<string, string[]> = {
  photography: ['professional cameras', 'studio lighting', 'natural light', 'high-end equipment', 'latest technology'],
  chefs: ['locally sourced ingredients', 'organic produce', 'fresh seafood', 'premium ingredients', 'seasonal ingredients'],
  massage: ['aromatherapy oils', 'therapeutic lotions', 'hot stones', 'essential oils', 'premium products'],
  training: ['free weights', 'resistance bands', 'cardio equipment', 'yoga mats', 'training equipment'],
  makeup: ['high-end cosmetics', 'professional products', 'long-lasting formulas', 'cruelty-free products', 'premium brands'],
  'spa-treatments': ['organic products', 'premium skincare', 'natural ingredients', 'luxury products', 'therapeutic products'],
  catering: ['fresh ingredients', 'premium products', 'locally sourced', 'organic options', 'high-quality ingredients']
}

/**
 * Generate full description for service
 */
export function generateFullDescription(category: string, hostName: string, location: string, years?: number): string {
  const templates = descriptionTemplates[category.toLowerCase()] || descriptionTemplates.photography
  const template = getRandomItem(templates.full)
  const specialty = getRandomItem(specialties[category.toLowerCase()] || specialties.photography)
  const style = getRandomItem(styles[category.toLowerCase()] || styles.photography)
  const product = getRandomItem(products[category.toLowerCase()] || products.photography)
  const yearsValue = years ?? getRandomNumber(5, 25)
  
  return template
    .replace(/{years}/g, yearsValue.toString())
    .replace(/{category}/g, category)
    .replace(/{specialty}/g, specialty)
    .replace(/{name}/g, hostName.split(' ')[0])
    .replace(/{location}/g, location)
    .replace(/{style}/g, style)
    .replace(/{technique}/g, specialty)
    .replace(/{product}/g, product)
    .replace(/{cuisine}/g, specialty)
    .replace(/{treatment}/g, specialty)
    .replace(/{technique}/g, style)
    .replace(/{focus}/g, specialty)
    .replace(/{approach}/g, style)
    .replace(/{method}/g, style)
    .replace(/{experience}/g, `${getRandomNumber(50, 500)}+ clients`)
    .replace(/{publications}/g, 'local publications')
    .replace(/{max_guests}/g, getRandomNumber(10, 50).toString())
}

/**
 * Generate short description for service
 */
export function generateShortDescription(category: string, location: string, years: number = getRandomNumber(5, 25)): string {
  const templates = descriptionTemplates[category.toLowerCase()] || descriptionTemplates.photography
  const template = getRandomItem(templates.short)
  const specialty = getRandomItem(specialties[category.toLowerCase()] || specialties.photography)
  
  return template
    .replace(/{years}/g, years.toString())
    .replace(/{category}/g, category)
    .replace(/{specialty}/g, specialty)
    .replace(/{location}/g, location)
}

/**
 * Get random specialty for category
 */
export function getSpecialty(category: string): string {
  return getRandomItem(specialties[category.toLowerCase()] || specialties.photography)
}

