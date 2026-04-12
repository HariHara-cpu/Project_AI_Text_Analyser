const { HfInference } = require('@huggingface/inference');
require('dotenv').config();

const apiKey = process.env.HUGGINGFACE_API_KEY;

if (!apiKey) {
  console.error('❌ HUGGINGFACE_API_KEY not found in .env file');
  process.exit(1);
}

const hf = new HfInference(apiKey);

async function testHuggingFace() {
  console.log('🔍 Testing HuggingFace API Connection...\n');

  try {
    // Test 1: Zero-shot classification
    console.log('1️⃣  Testing Zero-Shot Classification (BART)...');
    const sampleText = 'Invoice #12345 dated 2024-01-15 for $500.00. Bill To: Acme Corp.';
    
    const classificationResult = await hf.zeroShotClassification({
      model: 'facebook/bart-large-mnli',
      inputs: sampleText,
      parameters: {
        candidate_labels: ['invoice', 'resume', 'medical report', 'other'],
      },
    });

    console.log('✅ Classification successful!');
    // Handle both old and new API response formats
    const labels = classificationResult.labels || classificationResult[0]?.labels || [];
    const scores = classificationResult.scores || classificationResult[0]?.scores || [];
    
    if (labels.length > 0) {
      console.log(`   Top label: ${labels[0]}`);
      console.log(`   Confidence: ${(scores[0] * 100).toFixed(2)}%\n`);
    } else {
      console.log(`   Response: ${JSON.stringify(classificationResult)}\n`);
    }

    console.log('2️⃣  Testing Named Entity Recognition (BERT)...');
    const nerResult = await hf.tokenClassification({
      model: 'dslim/bert-base-NER',
      inputs: 'My name is John Smith and I live in New York.',
    });

    console.log('✅ NER successful!');
    // Handle both array and object responses
    const nerEntities = Array.isArray(nerResult) ? nerResult : (nerResult.data || nerResult);
    console.log(`   Entities found: ${nerEntities.length || 0}`);
    if (Array.isArray(nerEntities)) {
      nerEntities.slice(0, 5).forEach(entity => {
        console.log(`   - ${entity.entity_group || entity.label}: ${entity.word || entity.text} (confidence: ${((entity.score || 0) * 100).toFixed(2)}%)`);
      });
    } else {
      console.log(`   Response: ${JSON.stringify(nerEntities).slice(0, 200)}...`);
    }
    console.log('');

    console.log('🎉 All HuggingFace tests passed! Your API key is working correctly.\n');
    console.log('📋 Summary:');
    console.log('   ✅ Zero-shot Classification (BART) - Working');
    console.log('   ✅ Named Entity Recognition (BERT) - Working');
    console.log('   ✅ API Key validated and functional\n');
    return true;

  } catch (error) {
    console.error('❌ HuggingFace API Error:');
    console.error(`   Error: ${error.message}`);
    
    if (error.message.includes('401')) {
      console.error('   → Invalid API key. Check HUGGINGFACE_API_KEY in .env');
    } else if (error.message.includes('429')) {
      console.error('   → Rate limit exceeded. Try again later.');
    } else if (error.message.includes('500')) {
      console.error('   → HuggingFace server error. Try again later.');
    } else if (error.message.includes('network')) {
      console.error('   → Network error. Check your internet connection.');
    }
    
    console.error('\n📋 Troubleshooting:');
    console.error('   1. Verify HUGGINGFACE_API_KEY in .env file');
    console.error('   2. Check your internet connection');
    console.error('   3. Visit huggingface.co/settings/tokens to validate your API key');
    console.error('   4. Ensure your HF account has API access enabled\n');
    
    return false;
  }
}

testHuggingFace().then(success => {
  process.exit(success ? 0 : 1);
});
