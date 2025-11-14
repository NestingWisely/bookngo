/**
 * Realistic review text generation
 */

import { getRandomItem } from './data-generators'

/**
 * Generate realistic host reply text based on rating
 */
export function generateHostReply(rating: number, authorName?: string): string {
  const firstName = authorName ? authorName.split(' ')[0] : 'there'
  
  if (rating >= 5) {
    const replies = [
      `Thank you so much, ${firstName}! We're absolutely thrilled that you enjoyed the experience. Your kind words mean the world to us!`,
      `Wow, ${firstName}! Thank you for the amazing review. We're so happy we could make your day special. We'd love to have you back anytime!`,
      `Thank you, ${firstName}! We're delighted that you had such a wonderful time. It was our pleasure to host you!`,
      `${firstName}, thank you for the incredible feedback! We're honored that you chose us and we're thrilled we exceeded your expectations.`,
      `Thank you so much, ${firstName}! Your review brightened our day. We're so glad you had an amazing experience with us!`
    ]
    return getRandomItem(replies)
  } else if (rating >= 4) {
    const replies = [
      `Thank you, ${firstName}! We're so happy you enjoyed the experience. We appreciate your feedback and hope to see you again soon!`,
      `${firstName}, thank you for taking the time to leave a review. We're glad you had a great time and we'd love to host you again!`,
      `Thank you, ${firstName}! We really appreciate your kind words and are thrilled that you enjoyed yourself.`,
      `${firstName}, thank you for your feedback! We're delighted you had a positive experience and look forward to welcoming you back!`,
      `Thank you so much, ${firstName}! We're glad you enjoyed the service and we appreciate your review.`
    ]
    return getRandomItem(replies)
  } else if (rating >= 3) {
    const replies = [
      `Thank you for your honest feedback, ${firstName}. We appreciate you taking the time to review us and we'll use your comments to improve.`,
      `${firstName}, thank you for the review. We're sorry we didn't fully meet your expectations, but we're committed to improving our service.`,
      `Thank you, ${firstName}, for sharing your experience. We value all feedback and will work on addressing the areas you mentioned.`,
      `${firstName}, thank you for your feedback. We're always looking to improve and we appreciate you letting us know how we can do better.`,
      `Thank you, ${firstName}, for taking the time to review. We appreciate your honesty and will use your feedback to enhance our service.`
    ]
    return getRandomItem(replies)
  } else {
    const replies = [
      `Thank you for your feedback, ${firstName}. We're truly sorry that we didn't meet your expectations. Please reach out to us directly so we can make this right.`,
      `${firstName}, we sincerely apologize that your experience wasn't what you expected. We'd like to make this right - please contact us directly.`,
      `Thank you for sharing your experience, ${firstName}. We take all feedback seriously and would appreciate the opportunity to discuss this with you personally.`,
      `${firstName}, we're sorry to hear about your experience. We'd love to make it up to you - please reach out to us and we'll do our best to resolve this.`,
      `Thank you, ${firstName}, for your honest review. We're sorry we didn't meet your expectations. We're committed to improvement and would welcome the chance to discuss this further.`
    ]
    return getRandomItem(replies)
  }
}

// Review templates (positive)
const positiveReviewTemplates = [
  '{hostName} was absolutely amazing! {service} turned out {adjective} and exceeded all my expectations. I would {recommend} them again in a heartbeat!',
  'I had such a great experience with {hostName}! The {service} was {adjective} and {hostName} was {personality}. Highly recommend!',
  '{hostName} is incredibly {adjective}! The {service} was {adjective} and {hostName} was {personality}. I couldn\'t be happier with the results!',
  'Amazing experience with {hostName}! The {service} was {adjective} and {hostName} was {personality}. I would definitely use their services again!',
  '{hostName} did an outstanding job! The {service} was {adjective} and {hostName} was {personality}. I\'m so glad I chose them!',
  'I was blown away by {hostName}\'s work! The {service} was {adjective} and {hostName} was {personality}. I would highly recommend them!',
  '{hostName} exceeded my expectations! The {service} was {adjective} and {hostName} was {personality}. I\'m so happy with the results!',
  'Wonderful experience with {hostName}! The {service} was {adjective} and {hostName} was {personality}. I would definitely book again!',
  '{hostName} was fantastic! The {service} was {adjective} and {hostName} was {personality}. I couldn\'t have asked for better!',
  'I had an amazing experience with {hostName}! The {service} was {adjective} and {hostName} was {personality}. Highly recommend!',
  '{hostName} is a true professional! The {service} was {adjective} and {hostName} was {personality}. I would use their services again!',
  'Excellent work from {hostName}! The {service} was {adjective} and {hostName} was {personality}. I\'m very satisfied!',
  '{hostName} did a phenomenal job! The {service} was {adjective} and {hostName} was {personality}. I would definitely recommend!',
  'I was so impressed with {hostName}! The {service} was {adjective} and {hostName} was {personality}. Great experience!',
  '{hostName} was wonderful to work with! The {service} was {adjective} and {hostName} was {personality}. I would book again!',
  'Outstanding service from {hostName}! The {service} was {adjective} and {hostName} was {personality}. Highly recommend!',
  '{hostName} is incredibly talented! The {service} was {adjective} and {hostName} was {personality}. I\'m so happy with the results!',
  'I had a great experience with {hostName}! The {service} was {adjective} and {hostName} was {personality}. Would definitely use again!',
  '{hostName} was professional and {adjective}! The {service} was {adjective} and {hostName} was {personality}. Excellent work!',
  'Amazing results from {hostName}! The {service} was {adjective} and {hostName} was {personality}. I would highly recommend!'
]

// Review templates (neutral)
const neutralReviewTemplates = [
  '{hostName} did a good job with the {service}. It was {adjective} and {hostName} was {personality}. Overall, a positive experience.',
  'I had a decent experience with {hostName}. The {service} was {adjective} and {hostName} was {personality}. It met my expectations.',
  '{hostName} provided satisfactory service. The {service} was {adjective} and {hostName} was {personality}. It was what I expected.',
  'The {service} from {hostName} was {adjective}. {hostName} was {personality}. It was a fine experience overall.',
  '{hostName} did an okay job. The {service} was {adjective} and {hostName} was {personality}. It was acceptable.'
]

// Review templates (negative)
const negativeReviewTemplates = [
  'I was disappointed with {hostName}. The {service} was {adjective} and {hostName} was {personality}. I would not recommend.',
  'The {service} from {hostName} was not what I expected. It was {adjective} and {hostName} was {personality}. Not satisfied.',
  'I had issues with {hostName}. The {service} was {adjective} and {hostName} was {personality}. I would not use their services again.',
  '{hostName} did not meet my expectations. The {service} was {adjective} and {hostName} was {personality}. I was not happy.',
  'The {service} from {hostName} was {adjective}. {hostName} was {personality}. I would not recommend their services.'
]

// Adjectives for services
const serviceAdjectives = [
  'beautiful', 'stunning', 'amazing', 'wonderful', 'fantastic', 'excellent', 'outstanding',
  'incredible', 'phenomenal', 'perfect', 'gorgeous', 'lovely', 'brilliant', 'impressive',
  'professional', 'high-quality', 'top-notch', 'exceptional', 'remarkable', 'splendid',
  'good', 'nice', 'decent', 'satisfactory', 'acceptable', 'fine', 'adequate',
  'disappointing', 'unsatisfactory', 'poor', 'below expectations', 'not great'
]

// Personality adjectives
const personalityAdjectives = [
  'professional', 'friendly', 'accommodating', 'helpful', 'knowledgeable', 'experienced',
  'patient', 'understanding', 'responsive', 'reliable', 'punctual', 'organized',
  'creative', 'talented', 'skilled', 'expert', 'dedicated', 'passionate',
  'kind', 'courteous', 'respectful', 'polite', 'caring', 'attentive',
  'unprofessional', 'rude', 'unresponsive', 'unreliable', 'disorganized'
]

// Service type names
const serviceTypes: Record<string, string[]> = {
  photography: ['the photos', 'the photography', 'the pictures', 'the images', 'the shoot'],
  chefs: ['the food', 'the meal', 'the catering', 'the cooking', 'the dishes'],
  massage: ['the massage', 'the treatment', 'the therapy', 'the session', 'the service'],
  training: ['the training', 'the workout', 'the session', 'the coaching', 'the program'],
  makeup: ['the makeup', 'the look', 'the application', 'the styling', 'the service'],
  'spa-treatments': ['the treatment', 'the service', 'the spa experience', 'the session', 'the therapy'],
  catering: ['the catering', 'the food', 'the meal', 'the service', 'the dishes']
}

// Recommendation phrases
const recommendationPhrases = [
  'highly recommend', 'definitely recommend', 'strongly recommend', 'would recommend',
  'definitely use again', 'would use again', 'will use again', 'would book again'
]

/**
 * Generate review text based on rating
 */
export function generateReviewText(
  rating: number,
  hostName: string,
  category: string
): string {
  const serviceType = getRandomItem(serviceTypes[category.toLowerCase()] || serviceTypes.photography)
  const serviceAdjective = getServiceAdjective(rating)
  const personalityAdjective = getPersonalityAdjective(rating)
  const recommendPhrase = getRandomItem(recommendationPhrases)
  
  let template: string
  if (rating >= 4.5) {
    template = getRandomItem(positiveReviewTemplates)
  } else if (rating >= 3.5) {
    template = getRandomItem(neutralReviewTemplates)
  } else {
    template = getRandomItem(negativeReviewTemplates)
  }
  
  return template
    .replace(/{hostName}/g, hostName.split(' ')[0])
    .replace(/{service}/g, serviceType)
    .replace(/{adjective}/g, serviceAdjective)
    .replace(/{personality}/g, personalityAdjective)
    .replace(/{recommend}/g, recommendPhrase)
}

/**
 * Get service adjective based on rating
 */
function getServiceAdjective(rating: number): string {
  if (rating >= 4.5) {
    return getRandomItem([
      'beautiful', 'stunning', 'amazing', 'wonderful', 'fantastic', 'excellent', 'outstanding',
      'incredible', 'phenomenal', 'perfect', 'gorgeous', 'lovely', 'brilliant', 'impressive'
    ])
  } else if (rating >= 3.5) {
    return getRandomItem([
      'good', 'nice', 'decent', 'satisfactory', 'acceptable', 'fine', 'adequate'
    ])
  } else {
    return getRandomItem([
      'disappointing', 'unsatisfactory', 'poor', 'below expectations', 'not great'
    ])
  }
}

/**
 * Get personality adjective based on rating
 */
function getPersonalityAdjective(rating: number): string {
  if (rating >= 4.5) {
    return getRandomItem([
      'professional', 'friendly', 'accommodating', 'helpful', 'knowledgeable', 'experienced',
      'patient', 'understanding', 'responsive', 'reliable', 'punctual', 'organized',
      'creative', 'talented', 'skilled', 'expert', 'dedicated', 'passionate',
      'kind', 'courteous', 'respectful', 'polite', 'caring', 'attentive'
    ])
  } else if (rating >= 3.5) {
    return getRandomItem([
      'professional', 'friendly', 'helpful', 'knowledgeable', 'experienced'
    ])
  } else {
    return getRandomItem([
      'unprofessional', 'rude', 'unresponsive', 'unreliable', 'disorganized'
    ])
  }
}

/**
 * Generate additional review details (optional)
 */
export function generateReviewDetails(rating: number): string {
  if (rating >= 4.5) {
    const details = [
      ' Everything was handled professionally and on time.',
      ' The quality was exceptional and I was very pleased.',
      ' I would definitely use their services again in the future.',
      ' The attention to detail was impressive.',
      ' I couldn\'t have asked for a better experience.',
      ' The service exceeded my expectations.',
      ' I highly recommend them to anyone looking for quality service.',
      ' The results were exactly what I was hoping for.'
    ]
    return getRandomItem(details)
  } else if (rating >= 3.5) {
    const details = [
      ' It was a decent experience overall.',
      ' The service met my basic expectations.',
      ' I would consider using them again.',
      ' It was satisfactory but not exceptional.',
      ' The quality was acceptable for the price.'
    ]
    return getRandomItem(details)
  } else {
    const details = [
      ' I was not satisfied with the results.',
      ' The service did not meet my expectations.',
      ' I would not recommend their services.',
      ' There were issues that were not addressed.',
      ' The quality was not what I expected.'
    ]
    return getRandomItem(details)
  }
}

