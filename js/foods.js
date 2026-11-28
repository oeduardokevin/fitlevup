/* Strivon — Banco de alimentos (valores por 100g)
   Estrutura pronta para futura integração com API externa (TACO/USDA/OpenFoodFacts). */
window.FOOD_DB = [
  { name: 'Arroz branco cozido', emoji: '🍚', kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 },
  { name: 'Arroz integral cozido', emoji: '🍚', kcal: 124, protein: 2.6, carbs: 26, fat: 1.0 },
  { name: 'Feijão carioca cozido', emoji: '🫘', kcal: 76, protein: 4.8, carbs: 13.6, fat: 0.5 },
  { name: 'Feijão preto cozido', emoji: '🫘', kcal: 77, protein: 4.5, carbs: 14, fat: 0.5 },
  { name: 'Peito de frango grelhado', emoji: '🍗', kcal: 165, protein: 31, carbs: 0, fat: 3.6 },
  { name: 'Coxa de frango', emoji: '🍗', kcal: 209, protein: 26, carbs: 0, fat: 11 },
  { name: 'Ovo cozido', emoji: '🥚', kcal: 155, protein: 13, carbs: 1.1, fat: 11 },
  { name: 'Ovo mexido', emoji: '🍳', kcal: 168, protein: 11, carbs: 1.6, fat: 13 },
  { name: 'Batata cozida', emoji: '🥔', kcal: 86, protein: 1.7, carbs: 20, fat: 0.1 },
  { name: 'Batata doce cozida', emoji: '🍠', kcal: 86, protein: 1.6, carbs: 20, fat: 0.1 },
  { name: 'Carne bovina (patinho)', emoji: '🥩', kcal: 187, protein: 26, carbs: 0, fat: 9 },
  { name: 'Carne moída', emoji: '🥩', kcal: 212, protein: 26, carbs: 0, fat: 12 },
  { name: 'Leite integral', emoji: '🥛', kcal: 61, protein: 3.2, carbs: 4.8, fat: 3.3 },
  { name: 'Leite desnatado', emoji: '🥛', kcal: 35, protein: 3.4, carbs: 5, fat: 0.1 },
  { name: 'Banana', emoji: '🍌', kcal: 89, protein: 1.1, carbs: 23, fat: 0.3 },
  { name: 'Maçã', emoji: '🍎', kcal: 52, protein: 0.3, carbs: 14, fat: 0.2 },
  { name: 'Aveia em flocos', emoji: '🥣', kcal: 389, protein: 17, carbs: 66, fat: 7 },
  { name: 'Whey protein (pó)', emoji: '🥤', kcal: 400, protein: 80, carbs: 8, fat: 6 },
  { name: 'Macarrão cozido', emoji: '🍝', kcal: 158, protein: 5.8, carbs: 31, fat: 0.9 },
  { name: 'Salada (folhas)', emoji: '🥗', kcal: 17, protein: 1.4, carbs: 3.3, fat: 0.2 },
  { name: 'Pão francês', emoji: '🥖', kcal: 300, protein: 8, carbs: 59, fat: 3.1 },
  { name: 'Pão integral', emoji: '🍞', kcal: 247, protein: 13, carbs: 41, fat: 3.4 },
  { name: 'Tapioca', emoji: '🫓', kcal: 240, protein: 0, carbs: 60, fat: 0 },
  { name: 'Queijo minas', emoji: '🧀', kcal: 264, protein: 17, carbs: 3, fat: 20 },
  { name: 'Iogurte natural', emoji: '🥛', kcal: 61, protein: 3.5, carbs: 4.7, fat: 3.3 },
  { name: 'Atum em água', emoji: '🐟', kcal: 116, protein: 26, carbs: 0, fat: 1 },
  { name: 'Salmão grelhado', emoji: '🐟', kcal: 208, protein: 20, carbs: 0, fat: 13 },
  { name: 'Brócolis cozido', emoji: '🥦', kcal: 35, protein: 2.4, carbs: 7, fat: 0.4 },
  { name: 'Abacate', emoji: '🥑', kcal: 160, protein: 2, carbs: 9, fat: 15 },
  { name: 'Amendoim', emoji: '🥜', kcal: 567, protein: 26, carbs: 16, fat: 49 }
];

window.MEAL_TYPES = [
  { id: 'cafe', label: 'Café da manhã', emoji: '🌅' },
  { id: 'lanche_manha', label: 'Lanche da manhã', emoji: '🍎' },
  { id: 'almoco', label: 'Almoço', emoji: '🍽️' },
  { id: 'lanche_tarde', label: 'Lanche da tarde', emoji: '🥪' },
  { id: 'jantar', label: 'Jantar', emoji: '🌙' },
  { id: 'ceia', label: 'Ceia', emoji: '🌃' },
  { id: 'pre_treino', label: 'Pré-treino', emoji: '⚡' },
  { id: 'pos_treino', label: 'Pós-treino', emoji: '💪' }
];
