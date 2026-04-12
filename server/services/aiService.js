const { HfInference } = require('@huggingface/inference');
require('dotenv').config();

const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

class AIService {
  /**
   * Classify document type based on extracted text
   * @param {string} text - Extracted document text
   * @returns {Promise<{docType: string, confidence: number, modelUsed: string}>}
   */
  static async classifyDocument(text) {
    const truncatedText = text.substring(0, 1500); // API limit friendly
    const candidateLabels = [
      'invoice',
      'resume',
      'medical report',
      'salary slip',
      'contract',
      'receipt',
      'letter',
      'report',
      'other',
    ];

    try {
      const result = await hf.zeroShotClassification({
        model: 'facebook/bart-large-mnli',
        inputs: truncatedText,
        parameters: {
          candidate_labels: candidateLabels,
        },
      });

      // Handle both old and new API response formats
      const labels = result.labels || result[0]?.labels || [];
      const scores = result.scores || result[0]?.scores || [];
      
      if (labels.length === 0) {
        return this.fallbackClassify(text);
      }

      const topLabel = labels[0];
      const topScore = scores[0];

      return {
        docType: topLabel.replace(/\s+/g, '_'),
        confidence: parseFloat(topScore.toFixed(4)),
        modelUsed: 'facebook/bart-large-mnli',
      };
    } catch (error) {
      console.error('Classification error:', error.message);
      // Fallback: rule-based classification
      return this.fallbackClassify(text);
    }
  }

  /**
   * Extract entities from text using NER
   * @param {string} text - Document text
   * @returns {Promise<Array<{entityType: string, entityValue: string, confidence: number}>>}
   */
  static async extractEntities(text) {
    const truncatedText = text.substring(0, 2000);

    try {
      const result = await hf.tokenClassification({
        model: 'dslim/bert-base-NER',
        inputs: truncatedText,
      });

      // Handle both array and nested response formats
      const tokens = Array.isArray(result) ? result : (result.data || result[0] || []);
      
      if (!Array.isArray(tokens) || tokens.length === 0) {
        // Fallback to regex if no tokens found
        return this.extractRegexEntities(text);
      }

      // Map HuggingFace NER labels to our entity types
      const entityMap = {
        'PER': 'person_name',
        'B-PER': 'person_name',
        'I-PER': 'person_name',
        'ORG': 'organization',
        'B-ORG': 'organization',
        'I-ORG': 'organization',
        'LOC': 'location',
        'B-LOC': 'location',
        'I-LOC': 'location',
        'MISC': 'miscellaneous',
        'B-MISC': 'miscellaneous',
        'I-MISC': 'miscellaneous',
      };

      // Group consecutive tokens into entities
      const entities = [];
      let currentEntity = null;

      for (const token of tokens) {
        const entityType = entityMap[token.entity_group || token.entity] || 'other';
        const isBeginning = (token.entity || '').startsWith('B-') || !currentEntity || currentEntity.entityType !== entityType;

        if (isBeginning) {
          if (currentEntity) {
            entities.push(currentEntity);
          }
          currentEntity = {
            entityType,
            entityValue: token.word.replace(/^##/, ''),
            confidence: parseFloat((token.score || 0).toFixed(4)),
          };
        } else {
          // Continue the current entity
          const word = token.word.replace(/^##/, '');
          currentEntity.entityValue += (word.startsWith('##') ? '' : ' ') + word;
          currentEntity.confidence = parseFloat(
            (((currentEntity.confidence || 0) + (token.score || 0)) / 2).toFixed(4)
          );
        }
      }

      if (currentEntity) {
        entities.push(currentEntity);
      }

      // Additionally, extract patterns using regex for common fields
      const regexEntities = this.extractRegexEntities(text);
      entities.push(...regexEntities);

      // Deduplicate
      const seen = new Set();
      return entities.filter((e) => {
        const key = `${e.entityType}:${e.entityValue}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    } catch (error) {
      console.error('NER error:', error.message);
      // Fallback: regex-based extraction
      return this.extractRegexEntities(text);
    }
  }

  /**
   * Regex-based entity extraction for common patterns
   */
  static extractRegexEntities(text) {
    const entities = [];

    // Dates (various formats)
    const datePatterns = [
      /\b(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})\b/g,
      /\b(\d{4}[-\/]\d{1,2}[-\/]\d{1,2})\b/g,
      /\b(\w+\s\d{1,2},?\s\d{4})\b/g,
    ];
    for (const pattern of datePatterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        entities.push({ entityType: 'date', entityValue: match[1], confidence: 0.9 });
      }
    }

    // Amounts / Currency
    const amountPattern = /[\$\€\£\₹]?\s?(\d{1,3}(?:[,\.]\d{3})*(?:\.\d{2})?)\b/g;
    let amountMatch;
    while ((amountMatch = amountPattern.exec(text)) !== null) {
      const val = amountMatch[0].trim();
      if (val.match(/[\$\€\£\₹]/) || parseFloat(amountMatch[1].replace(/,/g, '')) > 100) {
        entities.push({ entityType: 'amount', entityValue: val, confidence: 0.85 });
      }
    }

    // Email
    const emailPattern = /[\w.-]+@[\w.-]+\.\w{2,}/g;
    let emailMatch;
    while ((emailMatch = emailPattern.exec(text)) !== null) {
      entities.push({ entityType: 'email', entityValue: emailMatch[0], confidence: 0.95 });
    }

    // Phone
    const phonePattern = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
    let phoneMatch;
    while ((phoneMatch = phonePattern.exec(text)) !== null) {
      entities.push({ entityType: 'phone', entityValue: phoneMatch[0], confidence: 0.9 });
    }

    return entities;
  }

  /**
   * Fallback rule-based classification
   */
  static fallbackClassify(text) {
    const lower = text.toLowerCase();
    const rules = [
      { keywords: ['invoice', 'bill to', 'total due', 'payment terms', 'invoice number', 'subtotal'], type: 'invoice' },
      { keywords: ['resume', 'curriculum vitae', 'work experience', 'education', 'skills', 'objective'], type: 'resume' },
      { keywords: ['patient', 'diagnosis', 'prescription', 'medical', 'doctor', 'hospital', 'treatment'], type: 'medical_report' },
      { keywords: ['salary', 'pay slip', 'gross salary', 'net pay', 'deductions', 'basic pay', 'earnings'], type: 'salary_slip' },
      { keywords: ['contract', 'agreement', 'parties', 'terms and conditions', 'hereby', 'clause'], type: 'contract' },
      { keywords: ['receipt', 'transaction', 'payment received', 'thank you for your purchase'], type: 'receipt' },
    ];

    let bestMatch = { type: 'other', score: 0 };

    for (const rule of rules) {
      const matches = rule.keywords.filter((kw) => lower.includes(kw)).length;
      const score = matches / rule.keywords.length;
      if (score > bestMatch.score) {
        bestMatch = { type: rule.type, score };
      }
    }

    return {
      docType: bestMatch.type,
      confidence: parseFloat(Math.max(bestMatch.score, 0.3).toFixed(4)),
      modelUsed: 'rule-based-fallback',
    };
  }
}

module.exports = AIService;
