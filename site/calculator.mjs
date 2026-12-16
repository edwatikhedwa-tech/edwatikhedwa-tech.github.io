                                                                 
                                                     
                                                       

                                  
                                   
                       
                          
                     
                                       
                               
                                  
 

                                   
                    
                    
                        
                              
                    
                     
 

/**
 * Расчёт государственных пошлин Роспатента (ПП РФ от 23.09.2025 № 1459)
 * и платных услуг ФИПС (Приказ № 107 от 27.02.2026, НДС 22%).
 */
export function calculateTrademarkBudget(input                 )                   {
  const classes = Math.max(1, Math.min(45, Math.floor(input.classesCount || 1)));
  const extraItems = Math.max(0, Math.floor(input.extraItemsCount || 0));

  // Этап 1 — пошлина за регистрацию заявки и экспертизу обозначения:
  // п. 2.1 (4 000 + 1 000 за класс свыше 1) + п. 2.4 (13 000 + 2 500 за класс свыше 1
  // + 500 за каждое наименование товара/услуги сверх 10 в одном классе).
  const stage1Fee = 17000 + 3500 * (classes - 1) + 500 * extraItems;

  // Этап 2 — пошлина за регистрацию товарного знака и выдачу свидетельства:
  // п. 2.11 (18 000 + 2 000 за класс свыше 5; электронное свидетельство включено)
  // + п. 2.14 (3 000 за свидетельство на бумажном носителе).
  const paperFee = input.certificateFormat === 'paper' ? 3000 : 0;
  const stage2Fee = 18000 + 2000 * Math.max(0, classes - 5) + paperFee;

  // Итого государственных пошлин Роспатента (без услуг BeBrand).
  const totalStateFee = stage1Fee + stage2Fee;

  // Ускоренный поиск ФИПС (приказ ФИПС от 27.02.2026 № 107, действует с 01.03.2026, НДС 22%):
  // п. 9.1 — 104 000 за поиск одного словесного обозначения, п. 11.1 — 104 000 за одно
  // изобразительное, срок 10 рабочих дней по 45 классам. Для комбинированного обозначения
  // выполняются два поиска (словесный и изобразительный): 104 000 × 2 = 208 000.
  // Это платная услуга ФИПС, а не государственная пошлина; в totalStateFee не входит.
  let fipsAccelerationFee = 0;
  if (input.speed === 'accelerated') {
    fipsAccelerationFee = input.designationType === 'combined' ? 208000 : 104000;
  }

  const bureauStandard = input.bureauStandardPrice ?? 39900;
  const bureauAccelerated = input.bureauAcceleratedPrice ?? 46000;
  const bureauFee = input.speed === 'accelerated' ? bureauAccelerated : bureauStandard;

  const grandTotal = totalStateFee + fipsAccelerationFee + bureauFee;

  return {
    stage1Fee,
    stage2Fee,
    totalStateFee,
    fipsAccelerationFee,
    bureauFee,
    grandTotal,
  };
}

export function formatRub(amount        )         {
  return new Intl.NumberFormat('ru-RU').format(amount) + ' ₽';
}
