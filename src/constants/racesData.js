// ============================================================================
// MESTRE DE BOLSO — Compêndio Completo de Raças / Espécies D&D 5.5e (SRD 2024)
// Inclui: Core da Raça, Traços Raciais e Linhagens / Ancestralidades (PT-BR & EN)
// ============================================================================

export const RACES_DATA = [
    // ========================================================================
    // 1. AASIMAR
    // ========================================================================
    {
        id: 'aasimar',
        name: { pt: 'Aasimar', en: 'Aasimar' },
        tagline: {
            pt: 'Mortais tocados pela centelha dos Planos Superiores, portadores de luz celestial ou fúria radiante.',
            en: 'Mortals touched by the spark of the Upper Planes, bearing celestial light or radiant fury.'
        },
        creatureType: { pt: 'Humanoide', en: 'Humanoid' },
        size: { pt: 'Médio (1,20m – 2,10m) ou Pequeno (60cm – 1,20m)', en: 'Medium (about 4–7 ft. tall) or Small (about 2–4 ft. tall)' },
        sizeCategory: 'Medium or Small',
        speed: '30 ft.',
        darkvision: '60 ft.',
        lifespan: { pt: '~160 anos', en: '~160 years' },
        languages: { pt: 'Comum e Celestial', en: 'Common and Celestial' },
        traits: [
            {
                name: { pt: 'Resistência Celestial', en: 'Celestial Resistance' },
                level: 1,
                desc: {
                    pt: 'Você tem Resistência a dano Necrótico e a dano Radiante.',
                    en: 'You have Resistance to Necrotic damage and Radiant damage.'
                }
            },
            {
                name: { pt: 'Visão no Escuro', en: 'Darkvision' },
                level: 1,
                desc: {
                    pt: 'Você possui Visão no Escuro com alcance de 60 ft.',
                    en: 'You have Darkvision with a range of 60 ft.'
                }
            },
            {
                name: { pt: 'Mãos Curativas', en: 'Healing Hands' },
                level: 1,
                desc: {
                    pt: 'Como uma Ação de Magia, você toca uma criatura e rola um número de d4s igual ao seu Bônus de Proficiência. A criatura recupera um número de Pontos de Vida igual ao total rolado. Após usar este traço, você só pode usá-lo novamente após terminar um Descanso Longo.',
                    en: 'As a Magic action, you touch a creature and roll a number of d4s equal to your Proficiency Bonus. The creature regains a number of Hit Points equal to the total rolled. Once you use this trait, you can’t use it again until you finish a Long Rest.'
                }
            },
            {
                name: { pt: 'Portador da Luz', en: 'Light Bearer' },
                level: 1,
                desc: {
                    pt: 'Você conhece o truque Luz (Light). Carisma é o seu atributo de conjuração para ele.',
                    en: 'You know the Light cantrip. Charisma is your spellcasting ability for it.'
                }
            },
            {
                name: { pt: 'Revelação Celestial', en: 'Celestial Revelation' },
                level: 3,
                desc: {
                    pt: 'Ao atingir o 3º nível, você pode se transformar como Ação Bônus usando uma das três Revelações abaixo (você escolhe qual sempre que ativa). A transformação dura 1 minuto ou até você encerrá-la (sem ação). Uma vez por turno durante a duração, você pode causar dano extra (Radiante ou Necrótico, conforme a revelação) igual ao seu Bônus de Proficiência a um alvo que você acertar com um ataque ou magia. Recupera em Descanso Longo.',
                    en: 'When you reach character level 3, you can transform as a Bonus Action using one of the three Revelations below (chosen each time you transform). It lasts for 1 minute or until you end it (no action). Once per turn during the duration, you can deal extra damage (Radiant or Necrotic, per option) equal to your Proficiency Bonus to one target you deal damage to. Regains on a Long Rest.'
                }
            }
        ],
        lineages: [
            {
                name: { pt: 'Asas Celestiais (Heavenly Wings)', en: 'Heavenly Wings' },
                summary: { pt: 'Deslocamento de Voo igual ao seu deslocamento • Dano Radiante extra', en: 'Fly Speed equal to your Speed • Extra Radiant damage' },
                desc: {
                    pt: 'Duas asas espectrais brotam das suas costas temporariamente. Até o fim da transformação, você recebe Deslocamento de Voo igual ao seu deslocamento base e seu dano extra de Revelação Celestial é Radiante.',
                    en: 'Two spectral wings sprout from your back temporarily. Until the transformation ends, you have a Fly Speed equal to your Speed, and your extra Celestial Revelation damage is Radiant.'
                }
            },
            {
                name: { pt: 'Radiância Interior (Inner Radiance)', en: 'Inner Radiance' },
                summary: { pt: 'Luz Plena 10 ft. + Dano Radiante em área ao fim do turno', en: 'Bright Light 10 ft. + AoE Radiant damage at end of turn' },
                desc: {
                    pt: 'Luz ardente irradia de seus olhos e boca. Você emite Luz Plena em um raio de 10 ft. e Penumbra por mais 10 ft. Ao final de cada um de seus turnos, cada criatura a até 10 ft. sofre dano Radiante igual ao seu Bônus de Proficiência.',
                    en: 'Searing light temporarily radiates from your eyes and mouth. You shed Bright Light in a 10 ft. radius and Dim Light for an additional 10 ft., and at the end of each of your turns, each creature within 10 ft. of you takes Radiant damage equal to your Proficiency Bonus.'
                }
            },
            {
                name: { pt: 'Mortalha Necrótica (Necrotic Shroud)', en: 'Necrotic Shroud' },
                summary: { pt: 'Amedronta inimigos a 10 ft. (CD CAR) • Dano Necrótico extra', en: 'Frightens foes within 10 ft. (CHA save) • Extra Necrotic damage' },
                desc: {
                    pt: 'Seus olhos tornam-se poços de escuridão e asas sombrias surgem brevemente. Criaturas (exceto aliados) a até 10 ft. devem passar em uma salvaguarda de Carisma (CD 8 + Prof. + Mod. CAR) ou ficam Amedrontadas de você até o fim do seu próximo turno. O dano extra da revelação é Necrótico.',
                    en: 'Your eyes briefly become pools of darkness, and flightless wings sprout from your back temporarily. Creatures other than your allies within 10 ft. must succeed on a Charisma saving throw (DC 8 + Prof + CHA mod) or have the Frightened condition until the end of your next turn. Your extra damage is Necrotic.'
                }
            }
        ]
    },

    // ========================================================================
    // 2. ANÃO (DWARF)
    // ========================================================================
    {
        id: 'dwarf',
        name: { pt: 'Anão', en: 'Dwarf' },
        tagline: {
            pt: 'Forjados em resiliência e pedra, famosos pela tenacidade incansável e maestria sob as montanhas.',
            en: 'Forged in resilience and stone, famed for tireless grit and mastery beneath the mountains.'
        },
        creatureType: { pt: 'Humanoide', en: 'Humanoid' },
        size: { pt: 'Médio (1,20m – 1,50m)', en: 'Medium (about 4–5 ft. tall)' },
        sizeCategory: 'Medium',
        speed: '30 ft.',
        darkvision: '120 ft.',
        lifespan: { pt: '~350 anos', en: '~350 years' },
        languages: { pt: 'Comum e Anão', en: 'Common and Dwarvish' },
        traits: [
            {
                name: { pt: 'Visão no Escuro Superior', en: 'Darkvision' },
                level: 1,
                desc: {
                    pt: 'Acostumado à vida subterrânea, você possui Visão no Escuro ampliada com alcance de 120 ft.',
                    en: 'Accustomed to life underground, you have enhanced Darkvision with a range of 120 ft.'
                }
            },
            {
                name: { pt: 'Resiliência Anã', en: 'Dwarven Resilience' },
                level: 1,
                desc: {
                    pt: 'Você tem Resistência a dano Venenoso e Vantagem em salvaguardas para evitar ou encerrar a condição Envenenado.',
                    en: 'You have Resistance to Poison damage. You also have Advantage on saving throws you make to avoid or end the Poisoned condition.'
                }
            },
            {
                name: { pt: 'Tenacidade Anã', en: 'Dwarven Toughness' },
                level: 1,
                desc: {
                    pt: 'Seu máximo de Pontos de Vida aumenta em 1, e aumenta em mais 1 sempre que você ganha um nível.',
                    en: 'Your Hit Point maximum increases by 1, and it increases by 1 again whenever you gain a level.'
                }
            },
            {
                name: { pt: 'Especialização em Pedras (Stonecunning)', en: 'Stonecunning' },
                level: 1,
                desc: {
                    pt: 'Como Ação Bônus, você ganha Sentido Sísmico (Tremorsense) com alcance de 60 ft. por 10 minutos, desde que esteja sobre uma superfície de pedra ou tocando uma superfície de pedra natural ou trabalhada. Você pode usar este traço um número de vezes igual ao seu Bônus de Proficiência e recupera todos os usos em um Descanso Longo.',
                    en: 'As a Bonus Action, you gain Tremorsense with a range of 60 ft. for 10 minutes. You must be on a stone surface or touching a stone surface to use this Tremorsense. You can use this Bonus Action a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest.'
                }
            }
        ],
        lineages: []
    },

    // ========================================================================
    // 3. DRACONATO (DRAGONBORN)
    // ========================================================================
    {
        id: 'dragonborn',
        name: { pt: 'Draconato', en: 'Dragonborn' },
        tagline: {
            pt: 'Descendentes orgulhosos dos dragões, portadores de sopro elemental e escamas ancestrais.',
            en: 'Proud descendants of dragons, wielding elemental breath and ancestral scales.'
        },
        creatureType: { pt: 'Humanoide', en: 'Humanoid' },
        size: { pt: 'Médio (1,50m – 2,10m)', en: 'Medium (about 5–7 ft. tall)' },
        sizeCategory: 'Medium',
        speed: '30 ft.',
        darkvision: '60 ft.',
        lifespan: { pt: '~80 anos', en: '~80 years' },
        languages: { pt: 'Comum e Dracônico', en: 'Common and Draconic' },
        traits: [
            {
                name: { pt: 'Ancestralidade Dracônica', en: 'Draconic Ancestry' },
                level: 1,
                desc: {
                    pt: 'Sua linhagem deriva de um tipo específico de dragão (veja as opções de Ancestralidade abaixo). Sua escolha define o tipo de dano da sua Arma de Sopro e da sua Resistência a Dano.',
                    en: 'Your lineage stems from a dragon progenitor. Choose the kind of dragon from the Ancestry options below; your choice affects your Breath Weapon and Damage Resistance traits.'
                }
            },
            {
                name: { pt: 'Arma de Sopro (Breath Weapon)', en: 'Breath Weapon' },
                level: 1,
                desc: {
                    pt: 'Quando realiza a ação de Ataque no seu turno, você pode substituir um dos seus ataques por uma exalação elemental em um Cone de 15 ft. ou uma Linha de 30 ft. de comprimento por 5 ft. de largura. Cada criatura na área faz uma salvaguarda de Destreza (CD 8 + Mod. CON + Prof.). Em falha, sofre 1d10 de dano do tipo da sua ancestralidade (metade em sucesso). O dano aumenta para 2d10 no 5º nível, 3d10 no 11º e 4d10 no 17º. Usos iguais ao seu Bônus de Proficiência por Descanso Longo.',
                    en: 'When you take the Attack action on your turn, you can replace one of your attacks with an exhalation of magical energy in either a 15 ft. Cone or a 30 ft. Line that is 5 ft. wide. Each creature in the area makes a Dexterity saving throw (DC 8 + CON mod + Prof). On a failed save, a creature takes 1d10 damage of your ancestry type (half on success). Damage scales to 2d10 (level 5), 3d10 (level 11), and 4d10 (level 17). Uses equal to Proficiency Bonus per Long Rest.'
                }
            },
            {
                name: { pt: 'Resistência a Dano', en: 'Damage Resistance' },
                level: 1,
                desc: {
                    pt: 'Você tem Resistência ao tipo de dano associado à sua Ancestralidade Dracônica.',
                    en: 'You have Resistance to the damage type determined by your Draconic Ancestry trait.'
                }
            },
            {
                name: { pt: 'Visão no Escuro', en: 'Darkvision' },
                level: 1,
                desc: {
                    pt: 'Você possui Visão no Escuro com alcance de 60 ft.',
                    en: 'You have Darkvision with a range of 60 ft.'
                }
            },
            {
                name: { pt: 'Voo Dracônico', en: 'Draconic Flight' },
                level: 5,
                desc: {
                    pt: 'Quando atinge o 5º nível, você pode canalizar magia dracônica como Ação Bônus para manifestar asas espectrais nas costas por 10 minutos (ou até retrair ou ficar Incapacitado). Enquanto ativas, você tem Deslocamento de Voo igual ao seu deslocamento base. Recupera em Descanso Longo.',
                    en: 'When you reach character level 5, you can channel draconic magic as a Bonus Action to sprout spectral wings for 10 minutes (or until retracted or Incapacitated). During that time, you have a Fly Speed equal to your Speed. Regains on a Long Rest.'
                }
            }
        ],
        lineages: [
            {
                name: { pt: 'Dragão Negro / Cobre (Ácido)', en: 'Black / Copper Dragon (Acid)' },
                summary: { pt: 'Tipo de Dano e Resistência: Ácido', en: 'Damage Type & Resistance: Acid' },
                desc: {
                    pt: 'Sopro corrosivo e escamas resistentes a Ácido. Ideal contra inimigos com alta armadura ou monstros de pântanos e cavernas.',
                    en: 'Corrosive breath and Acid-resistant scales. Well-suited for caustic environments and foes.'
                }
            },
            {
                name: { pt: 'Dragão Azul / Bronze (Elétrico)', en: 'Blue / Bronze Dragon (Lightning)' },
                summary: { pt: 'Tipo de Dano e Resistência: Elétrico', en: 'Damage Type & Resistance: Lightning' },
                desc: {
                    pt: 'Sopro de relâmpago crepitante e resistência a dano Elétrico.',
                    en: 'Crackling lightning breath and Resistance to Lightning damage.'
                }
            },
            {
                name: { pt: 'Dragão Vermelho / Ouro / Latão (Fogo)', en: 'Red / Gold / Brass Dragon (Fire)' },
                summary: { pt: 'Tipo de Dano e Resistência: Fogo', en: 'Damage Type & Resistance: Fire' },
                desc: {
                    pt: 'Chamas dracônicas clássicas e resistência a um dos tipos de dano mais comuns em combate: Fogo.',
                    en: 'Classic draconic flames and Resistance to Fire, one of the most common damage types in combat.'
                }
            },
            {
                name: { pt: 'Dragão Branco / Prata (Frio)', en: 'White / Silver Dragon (Cold)' },
                summary: { pt: 'Tipo de Dano e Resistência: Frio', en: 'Damage Type & Resistance: Cold' },
                desc: {
                    pt: 'Sopro glacial congelante e resistência a dano de Frio.',
                    en: 'Freezing glacial breath and Resistance to Cold damage.'
                }
            },
            {
                name: { pt: 'Dragão Verde (Venenoso)', en: 'Green Dragon (Poison)' },
                summary: { pt: 'Tipo de Dano e Resistência: Venenoso', en: 'Damage Type & Resistance: Poison' },
                desc: {
                    pt: 'Nuvem tóxica nociva e resistência natural a dano Venenoso.',
                    en: 'Noxious toxic breath and natural Resistance to Poison damage.'
                }
            }
        ]
    },

    // ========================================================================
    // 4. ELFO (ELF)
    // ========================================================================
    {
        id: 'elf',
        name: { pt: 'Elfo', en: 'Elf' },
        tagline: {
            pt: 'Seres graciosos de herança feérica, com sentidos aguçados, longevidade e afinidade mágica inata.',
            en: 'Graceful beings of fey heritage, gifted with keen senses, longevity, and innate magic.'
        },
        creatureType: { pt: 'Humanoide', en: 'Humanoid' },
        size: { pt: 'Médio (1,50m – 1,80m)', en: 'Medium (about 5–6 ft. tall)' },
        sizeCategory: 'Medium',
        speed: '30 ft.',
        darkvision: '60 ft.',
        lifespan: { pt: '~750 anos', en: '~750 years' },
        languages: { pt: 'Comum e Élfico', en: 'Common and Elvish' },
        traits: [
            {
                name: { pt: 'Visão no Escuro', en: 'Darkvision' },
                level: 1,
                desc: {
                    pt: 'Você possui Visão no Escuro com alcance de 60 ft. (aumenta para 120 ft. se escolher a linhagem Drow).',
                    en: 'You have Darkvision with a range of 60 ft. (increases to 120 ft. if you choose the Drow lineage).'
                }
            },
            {
                name: { pt: 'Linhagem Élfica', en: 'Elven Lineage' },
                level: 1,
                desc: {
                    pt: 'Você faz parte de uma linhagem que concede poderes sobrenaturais (Drow, Alto Elfo ou Elfo da Floresta). Você recebe o benefício do 1º nível imediatamente e desbloqueia magias adicionais no 3º e 5º níveis (1x por Descanso Longo sem espaço de magia, ou usando espaços que possuir). Atributo de conjuração: Inteligência, Sabedoria ou Carisma (escolhido na criação).',
                    en: 'You are part of a lineage that grants supernatural abilities (Drow, High Elf, or Wood Elf). You gain the 1st-level benefit immediately and unlock additional spells at levels 3 and 5 (once per Long Rest without a spell slot, or with spell slots you have). Spellcasting ability: INT, WIS, or CHA.'
                }
            },
            {
                name: { pt: 'Ancestralidade Feérica', en: 'Fey Ancestry' },
                level: 1,
                desc: {
                    pt: 'Você tem Vantagem em salvaguardas para evitar ou encerrar a condição Enfeitiçado.',
                    en: 'You have Advantage on saving throws you make to avoid or end the Charmed condition.'
                }
            },
            {
                name: { pt: 'Sentidos Aguçados', en: 'Keen Senses' },
                level: 1,
                desc: {
                    pt: 'Você tem proficiência em uma perícia à sua escolha entre: Intuição, Percepção ou Sobrevivência.',
                    en: 'You have proficiency in the Insight, Perception, or Survival skill.'
                }
            },
            {
                name: { pt: 'Transe', en: 'Trance' },
                level: 1,
                desc: {
                    pt: 'Magia não pode colocá-lo para dormir, e você não precisa dormir. Você conclui um Descanso Longo em 4 horas se passar esse tempo em uma meditação semelhante ao transe, mantendo-se consciente.',
                    en: 'You don’t need to sleep, and magic can’t put you to sleep. You can finish a Long Rest in 4 hours if you spend those hours in a trancelike meditation, during which you retain consciousness.'
                }
            }
        ],
        lineages: [
            {
                name: { pt: 'Drow (Elfo Negro)', en: 'Drow' },
                summary: { pt: 'Visão no Escuro 120 ft. • Luzes Dançantes • Fogo das Fadas (Nv. 3) • Escuridão (Nv. 5)', en: 'Darkvision 120 ft. • Dancing Lights • Faerie Fire (Lvl 3) • Darkness (Lvl 5)' },
                desc: {
                    pt: 'Sua Visão no Escuro aumenta para 120 ft. e você conhece o truque Luzes Dançantes. No 3º nível, aprende Fogo das Fadas; no 5º nível, aprende Escuridão.',
                    en: 'The range of your Darkvision increases to 120 ft., and you know the Dancing Lights cantrip. At 3rd level you gain Faerie Fire, and at 5th level Darkness.'
                }
            },
            {
                name: { pt: 'Alto Elfo (High Elf)', en: 'High Elf' },
                summary: { pt: 'Prestidigitação Arcana (trocável) • Detectar Magia (Nv. 3) • Passo Nebuloso (Nv. 5)', en: 'Prestidigitation (swappable) • Detect Magic (Lvl 3) • Misty Step (Lvl 5)' },
                desc: {
                    pt: 'Você conhece o truque Prestidigitação Arcana e pode trocá-lo por qualquer outro truque da lista de Mago após um Descanso Longo. No 3º nível aprende Detectar Magia; no 5º nível aprende Passo Nebuloso.',
                    en: 'You know the Prestidigitation cantrip, and whenever you finish a Long Rest you can replace it with a different cantrip from the Wizard spell list. At 3rd level you gain Detect Magic, and at 5th level Misty Step.'
                }
            },
            {
                name: { pt: 'Elfo da Floresta (Wood Elf)', en: 'Wood Elf' },
                summary: { pt: 'Deslocamento 35 ft. • Druidismo • Passos Longos (Nv. 3) • Passos sem Pegadas (Nv. 5)', en: 'Speed 35 ft. • Druidcraft • Longstrider (Lvl 3) • Pass without Trace (Lvl 5)' },
                desc: {
                    pt: 'Seu deslocamento base aumenta para 35 ft. e você conhece o truque Druidismo. No 3º nível aprende Passos Longos; no 5º nível aprende Passos sem Pegadas.',
                    en: 'Your Speed increases to 35 ft., and you know the Druidcraft cantrip. At 3rd level you gain Longstrider, and at 5th level Pass without Trace.'
                }
            }
        ]
    },

    // ========================================================================
    // 5. GNOMO (GNOME)
    // ========================================================================
    {
        id: 'gnome',
        name: { pt: 'Gnomo', en: 'Gnome' },
        tagline: {
            pt: 'Inventores engenhosos e ilusionistas curiosos com mentes extraordinariamente resistentes à magia.',
            en: 'Clever inventors and curious illusionists with remarkably magic-resistant minds.'
        },
        creatureType: { pt: 'Humanoide', en: 'Humanoid' },
        size: { pt: 'Pequeno (90cm – 1,20m)', en: 'Small (about 3–4 ft. tall)' },
        sizeCategory: 'Small',
        speed: '30 ft.',
        darkvision: '60 ft.',
        lifespan: { pt: '~425 anos', en: '~425 years' },
        languages: { pt: 'Comum e Gnômico', en: 'Common and Gnomish' },
        traits: [
            {
                name: { pt: 'Visão no Escuro', en: 'Darkvision' },
                level: 1,
                desc: {
                    pt: 'Você possui Visão no Escuro com alcance de 60 ft.',
                    en: 'You have Darkvision with a range of 60 ft.'
                }
            },
            {
                name: { pt: 'Astúcia Gnômica', en: 'Gnomish Cunning' },
                level: 1,
                desc: {
                    pt: 'Você tem Vantagem em todas as salvaguardas de Inteligência, Sabedoria e Carisma.',
                    en: 'You have Advantage on Intelligence, Wisdom, and Charisma saving throws.'
                }
            },
            {
                name: { pt: 'Linhagem Gnômica', en: 'Gnomish Lineage' },
                level: 1,
                desc: {
                    pt: 'Você escolhe entre Gnomo da Floresta ou Gnomo das Rochas (veja abaixo). Inteligência, Sabedoria ou Carisma é o seu atributo de conjuração para as magias desta característica.',
                    en: 'You choose either Forest Gnome or Rock Gnome (see below). Intelligence, Wisdom, or Charisma is your spellcasting ability for any spells cast with this trait.'
                }
            }
        ],
        lineages: [
            {
                name: { pt: 'Gnomo da Floresta (Forest Gnome)', en: 'Forest Gnome' },
                summary: { pt: 'Ilusão Menor • Falar com Animais (PBx/Descanso Longo)', en: 'Minor Illusion • Speak with Animals (PBx/Long Rest)' },
                desc: {
                    pt: 'Você conhece o truque Ilusão Menor e tem a magia Falar com Animais sempre preparada, podendo conjurá-la sem gastar espaço de magia um número de vezes igual ao seu Bônus de Proficiência por Descanso Longo (ou com espaços de magia).',
                    en: 'You know the Minor Illusion cantrip and always have the Speak with Animals spell prepared. You can cast it without a spell slot a number of times equal to your Proficiency Bonus per Long Rest (or with spell slots).'
                }
            },
            {
                name: { pt: 'Gnomo das Rochas (Rock Gnome)', en: 'Rock Gnome' },
                summary: { pt: 'Consertar + Prestidigitação • Engenhocas Mecânicas (Clockwork)', en: 'Mending + Prestidigitation • Clockwork Devices' },
                desc: {
                    pt: 'Você conhece os truques Consertar e Prestidigitação Arcana. Além disso, pode gastar 10 minutos conjurando Prestidigitação para criar um dispositivo mecânico Miúdo (CA 5, 1 PV) que produz um dos efeitos do truque ao ser tocado (até 3 dispositivos ativos por até 8 horas).',
                    en: 'You know the Mending and Prestidigitation cantrips. In addition, you can spend 10 minutes casting Prestidigitation to create a Tiny clockwork device (AC 5, 1 HP) that produces one of the cantrip’s effects when touched (up to 3 devices active for 8 hours).'
                }
            }
        ]
    },

    // ========================================================================
    // 6. GOLIAS (GOLIATH)
    // ========================================================================
    {
        id: 'goliath',
        name: { pt: 'Golias', en: 'Goliath' },
        tagline: {
            pt: 'Filhos imponentes das montanhas que carregam o poder bruto e sobrenatural dos gigantes ancestrais.',
            en: 'Towering mountain folk carrying the raw, supernatural might of ancestral giants.'
        },
        creatureType: { pt: 'Humanoide', en: 'Humanoid' },
        size: { pt: 'Médio (2,10m – 2,40m)', en: 'Medium (about 7–8 ft. tall)' },
        sizeCategory: 'Medium',
        speed: '35 ft.',
        darkvision: null,
        lifespan: { pt: '~80 anos', en: '~80 years' },
        languages: { pt: 'Comum e Gigante', en: 'Common and Giant' },
        traits: [
            {
                name: { pt: 'Ancestralidade Gigante', en: 'Giant Ancestry' },
                level: 1,
                desc: {
                    pt: 'Você descende dos gigantes. Escolha uma das seis bênçãos ancestrais abaixo (Nuvens, Fogo, Gelo, Colina, Pedra ou Tempestade). Você pode usar o benefício escolhido um número de vezes igual ao seu Bônus de Proficiência e recupera todos os usos em um Descanso Longo.',
                    en: 'You are descended from Giants. Choose one of the six ancestral boons below (Cloud, Fire, Frost, Hill, Stone, or Storm). You can use the chosen benefit a number of times equal to your Proficiency Bonus, regaining all uses on a Long Rest.'
                }
            },
            {
                name: { pt: 'Forma Grande (Large Form)', en: 'Large Form' },
                level: 5,
                desc: {
                    pt: 'A partir do 5º nível, como Ação Bônus, você pode mudar seu tamanho para Grande por 10 minutos (se houver espaço). Enquanto durar, você tem Vantagem em testes de Força e seu deslocamento aumenta em 10 ft. Recupera em Descanso Longo.',
                    en: 'Starting at character level 5, you can change your size to Large as a Bonus Action for 10 minutes (if you are in a big enough space). For that duration, you have Advantage on Strength checks, and your Speed increases by 10 ft. Regains on a Long Rest.'
                }
            },
            {
                name: { pt: 'Porte Poderoso', en: 'Powerful Build' },
                level: 1,
                desc: {
                    pt: 'Você tem Vantagem em qualquer teste de atributo feito para encerrar a condição Agarrado. Além disso, conta como um tamanho maior ao determinar sua capacidade de carga.',
                    en: 'You have Advantage on any ability check you make to end the Grappled condition. You also count as one size larger when determining your carrying capacity.'
                }
            }
        ],
        lineages: [
            {
                name: { pt: 'Salto das Nuvens (Cloud’s Jaunt)', en: 'Cloud’s Jaunt (Cloud Giant)' },
                summary: { pt: 'Ação Bônus: Teletransporte mágico de até 30 ft.', en: 'Bonus Action: Magical teleport up to 30 ft.' },
                desc: {
                    pt: 'Como Ação Bônus, você se teletransporta magicamente até 30 ft. para um espaço desocupado que possa ver.',
                    en: 'As a Bonus Action, you magically teleport up to 30 ft. to an unoccupied space you can see.'
                }
            },
            {
                name: { pt: 'Queimadura do Fogo (Fire’s Burn)', en: 'Fire’s Burn (Fire Giant)' },
                summary: { pt: 'Ao acertar um ataque: +1d10 de dano de Fogo', en: 'On attack hit: +1d10 Fire damage' },
                desc: {
                    pt: 'Quando acertar um alvo com uma jogada de ataque e causar dano, você pode causar 1d10 de dano de Fogo extra.',
                    en: 'When you hit a target with an attack roll and deal damage to it, you can also deal 1d10 Fire damage to that target.'
                }
            },
            {
                name: { pt: 'Frio Glacial (Frost’s Chill)', en: 'Frost’s Chill (Frost Giant)' },
                summary: { pt: 'Ao acertar: +1d6 de dano de Frio e -10 ft. de deslocamento', en: 'On hit: +1d6 Cold damage and -10 ft. target speed' },
                desc: {
                    pt: 'Quando acertar um alvo com uma jogada de ataque e causar dano, cause 1d6 de dano de Frio extra e reduza o deslocamento dele em 10 ft. até o início do seu próximo turno.',
                    en: 'When you hit a target with an attack roll and deal damage to it, you can also deal 1d6 Cold damage and reduce its Speed by 10 ft. until the start of your next turn.'
                }
            },
            {
                name: { pt: 'Tombo da Colina (Hill’s Tumble)', en: 'Hill’s Tumble (Hill Giant)' },
                summary: { pt: 'Ao acertar criatura Grande ou menor: derruba Caída (sem save)', en: 'On hit vs Large or smaller: knock Prone (no save)' },
                desc: {
                    pt: 'Quando acertar uma criatura de tamanho Grande ou menor com uma jogada de ataque e causar dano, você pode aplicar a condição Caído (Prone) nela automaticamente.',
                    en: 'When you hit a Large or smaller creature with an attack roll and deal damage to it, you can give that target the Prone condition.'
                }
            },
            {
                name: { pt: 'Resistência da Pedra (Stone’s Endurance)', en: 'Stone’s Endurance (Stone Giant)' },
                summary: { pt: 'Reação ao sofrer dano: reduz em 1d12 + Mod. CON', en: 'Reaction when taking damage: reduce by 1d12 + CON mod' },
                desc: {
                    pt: 'Quando sofrer dano, use sua Reação para rolar 1d12, somar seu modificador de Constituição e reduzir o dano sofrido por esse total.',
                    en: 'When you take damage, you can take a Reaction to roll 1d12. Add your Constitution modifier to the number rolled and reduce the damage by that total.'
                }
            },
            {
                name: { pt: 'Trovão da Tempestade (Storm’s Thunder)', en: 'Storm’s Thunder (Storm Giant)' },
                summary: { pt: 'Reação ao sofrer dano a 60 ft.: causa 1d8 de dano Trovejante', en: 'Reaction on damage within 60 ft.: deal 1d8 Thunder damage' },
                desc: {
                    pt: 'Quando sofrer dano de uma criatura a até 60 ft., você pode usar sua Reação para causar 1d8 de dano Trovejante de volta nela.',
                    en: 'When you take damage from a creature within 60 ft. of you, you can take a Reaction to deal 1d8 Thunder damage to that creature.'
                }
            }
        ]
    },

    // ========================================================================
    // 7. HALFLING
    // ========================================================================
    {
        id: 'halfling',
        name: { pt: 'Halfling', en: 'Halfling' },
        tagline: {
            pt: 'Aventureiros ágeis, corajosos e abençoados com uma sorte quase sobrenatural em momentos decisivos.',
            en: 'Nimble, courageous folk blessed with uncanny luck in the most crucial moments.'
        },
        creatureType: { pt: 'Humanoide', en: 'Humanoid' },
        size: { pt: 'Pequeno (60cm – 90cm)', en: 'Small (about 2–3 ft. tall)' },
        sizeCategory: 'Small',
        speed: '30 ft.',
        darkvision: null,
        lifespan: { pt: '~150 anos', en: '~150 years' },
        languages: { pt: 'Comum e Halfling', en: 'Common and Halfling' },
        traits: [
            {
                name: { pt: 'Corajoso (Brave)', en: 'Brave' },
                level: 1,
                desc: {
                    pt: 'Você tem Vantagem em salvaguardas para evitar ou encerrar a condição Amedrontado.',
                    en: 'You have Advantage on saving throws you make to avoid or end the Frightened condition.'
                }
            },
            {
                name: { pt: 'Agilidade Halfling', en: 'Halfling Nimbleness' },
                level: 1,
                desc: {
                    pt: 'Você pode se mover através do espaço de qualquer criatura que seja de um tamanho maior que o seu, mas não pode parar nesse espaço.',
                    en: 'You can move through the space of any creature that is a size larger than you, but you can’t stop in the same space.'
                }
            },
            {
                name: { pt: 'Sorte (Luck)', en: 'Luck' },
                level: 1,
                desc: {
                    pt: 'Quando rolar um 1 natural no d20 em um Teste de d20 (ataque, salvaguarda ou teste de atributo), você pode rerrolar o dado e deve usar o novo resultado.',
                    en: 'When you roll a 1 on the d20 of a D20 Test, you can reroll the die, and you must use the new roll.'
                }
            },
            {
                name: { pt: 'Furtividade Natural', en: 'Naturally Stealthy' },
                level: 1,
                desc: {
                    pt: 'Você pode realizar a ação de Esconder-se mesmo quando estiver obscurecido apenas por uma criatura que seja pelo menos um tamanho maior que você.',
                    en: 'You can take the Hide action even when you are obscured only by a creature that is at least one size larger than you.'
                }
            }
        ],
        lineages: []
    },

    // ========================================================================
    // 8. HUMANO (HUMAN)
    // ========================================================================
    {
        id: 'human',
        name: { pt: 'Humano', en: 'Human' },
        tagline: {
            pt: 'Adaptáveis, ambiciosos e infinitamente versáteis — capazes de se destacar em qualquer caminho.',
            en: 'Adaptable, ambitious, and endlessly versatile—able to excel on any path.'
        },
        creatureType: { pt: 'Humanoide', en: 'Humanoid' },
        size: { pt: 'Médio (1,20m – 2,10m) ou Pequeno (60cm – 1,20m)', en: 'Medium (about 4–7 ft. tall) or Small (about 2–4 ft. tall)' },
        sizeCategory: 'Medium or Small',
        speed: '30 ft.',
        darkvision: null,
        lifespan: { pt: '~80 anos', en: '~80 years' },
        languages: { pt: 'Comum e mais um idioma padrão à escolha', en: 'Common and one other standard language of your choice' },
        traits: [
            {
                name: { pt: 'Engenhoso (Resourceful)', en: 'Resourceful' },
                level: 1,
                desc: {
                    pt: 'Você recebe Inspiração Heroica (Heroic Inspiration) sempre que terminar um Descanso Longo.',
                    en: 'You gain Heroic Inspiration whenever you finish a Long Rest.'
                }
            },
            {
                name: { pt: 'Habilidoso (Skillful)', en: 'Skillful' },
                level: 1,
                desc: {
                    pt: 'Você ganha proficiência em uma perícia à sua escolha.',
                    en: 'You gain proficiency in one skill of your choice.'
                }
            },
            {
                name: { pt: 'Versátil (Versatile)', en: 'Versatile' },
                level: 1,
                desc: {
                    pt: 'Você recebe um Talento de Origem (Origin Feat) à sua escolha (como Habilidoso, Alerta, Iniciado em Magia ou Vigoroso).',
                    en: 'You gain an Origin feat of your choice (such as Skilled, Alert, Magic Initiate, or Tough).'
                }
            }
        ],
        lineages: []
    },

    // ========================================================================
    // 9. ORC
    // ========================================================================
    {
        id: 'orc',
        name: { pt: 'Orc', en: 'Orc' },
        tagline: {
            pt: 'Guerreiros incansáveis dotados de vigor explosivo e determinação que desafia até a morte.',
            en: 'Relentless warriors blessed with explosive stamina and determination that defies death itself.'
        },
        creatureType: { pt: 'Humanoide', en: 'Humanoid' },
        size: { pt: 'Médio (1,80m – 2,10m)', en: 'Medium (about 6–7 ft. tall)' },
        sizeCategory: 'Medium',
        speed: '30 ft.',
        darkvision: '120 ft.',
        lifespan: { pt: '~80 anos', en: '~80 years' },
        languages: { pt: 'Comum e Orc', en: 'Common and Orc' },
        traits: [
            {
                name: { pt: 'Impulso de Adrenalina', en: 'Adrenaline Rush' },
                level: 1,
                desc: {
                    pt: 'Você pode realizar a ação de Disparada (Dash) como Ação Bônus. Ao fazer isso, recebe Pontos de Vida Temporários iguais ao seu Bônus de Proficiência. Usos iguais ao seu Bônus de Proficiência, recuperando todos em um Descanso Curto ou Longo.',
                    en: 'You can take the Dash action as a Bonus Action. When you do so, you gain a number of Temporary Hit Points equal to your Proficiency Bonus. You can use this trait a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Short or Long Rest.'
                }
            },
            {
                name: { pt: 'Visão no Escuro Superior', en: 'Darkvision' },
                level: 1,
                desc: {
                    pt: 'Você possui Visão no Escuro ampliada com alcance de 120 ft.',
                    en: 'You have enhanced Darkvision with a range of 120 ft.'
                }
            },
            {
                name: { pt: 'Resistência Implacável', en: 'Relentless Endurance' },
                level: 1,
                desc: {
                    pt: 'Quando você for reduzido a 0 Pontos de Vida, mas não morrer instantaneamente, pode escolher cair para 1 Ponto de Vida no lugar. Recupera após terminar um Descanso Longo.',
                    en: 'When you are reduced to 0 Hit Points but not killed outright, you can drop to 1 Hit Point instead. Once you use this trait, you can’t do so again until you finish a Long Rest.'
                }
            }
        ],
        lineages: []
    },

    // ========================================================================
    // 10. TIEFLING
    // ========================================================================
    {
        id: 'tiefling',
        name: { pt: 'Tiefling', en: 'Tiefling' },
        tagline: {
            pt: 'Marcados pelos Planos Inferiores, combinam presença sobrenatural, resistência elemental e magia inata.',
            en: 'Marked by the Lower Planes, blending uncanny presence, elemental resistance, and innate magic.'
        },
        creatureType: { pt: 'Humanoide', en: 'Humanoid' },
        size: { pt: 'Médio (1,20m – 2,10m) ou Pequeno (90cm – 1,20m)', en: 'Medium (about 4–7 ft. tall) or Small (about 3–4 ft. tall)' },
        sizeCategory: 'Medium or Small',
        speed: '30 ft.',
        darkvision: '60 ft.',
        lifespan: { pt: '~100 anos', en: '~100 years' },
        languages: { pt: 'Comum e Infernal (ou Abissal)', en: 'Common and Infernal (or Abyssal)' },
        traits: [
            {
                name: { pt: 'Visão no Escuro', en: 'Darkvision' },
                level: 1,
                desc: {
                    pt: 'Você possui Visão no Escuro com alcance de 60 ft.',
                    en: 'You have Darkvision with a range of 60 ft.'
                }
            },
            {
                name: { pt: 'Legado Corruptor (Fiendish Legacy)', en: 'Fiendish Legacy' },
                level: 1,
                desc: {
                    pt: 'Você escolhe um Legado dos Planos Inferiores abaixo (Abissal, Ctônico ou Infernal). Você recebe a resistência e o truque no 1º nível, e magias adicionais no 3º e 5º níveis (1x por Descanso Longo sem espaço de magia, ou usando espaços que possuir). Atributo de conjuração: Inteligência, Sabedoria ou Carisma.',
                    en: 'Choose a Lower Planes legacy below (Abyssal, Chthonic, or Infernal). You gain its resistance and cantrip at 1st level, plus additional spells at levels 3 and 5 (once per Long Rest without a spell slot, or using spell slots you have). Spellcasting ability: INT, WIS, or CHA.'
                }
            },
            {
                name: { pt: 'Presença Sobrenatural', en: 'Otherworldly Presence' },
                level: 1,
                desc: {
                    pt: 'Você conhece o truque Taumaturgia (Thaumaturgy). Ao conjurá-lo com este traço, usa o mesmo atributo de conjuração do seu Legado Corruptor.',
                    en: 'You know the Thaumaturgy cantrip. When you cast it with this trait, the spell uses the same spellcasting ability you use for your Fiendish Legacy trait.'
                }
            }
        ],
        lineages: [
            {
                name: { pt: 'Abissal (Abyssal)', en: 'Abyssal' },
                summary: { pt: 'Resistência: Venenoso • Rajada de Veneno • Raio Adoecente (Nv. 3) • Imobilizar Pessoa (Nv. 5)', en: 'Resistance: Poison • Poison Spray • Ray of Sickness (Lvl 3) • Hold Person (Lvl 5)' },
                desc: {
                    pt: 'Ligado ao Abismo: você recebe Resistência a dano Venenoso e conhece o truque Rajada de Veneno. No 3º nível aprende Raio Adoecente; no 5º nível aprende Imobilizar Pessoa.',
                    en: 'Tied to the Abyss: you have Resistance to Poison damage and know the Poison Spray cantrip. At 3rd level you gain Ray of Sickness, and at 5th level Hold Person.'
                }
            },
            {
                name: { pt: 'Ctônico (Chthonic)', en: 'Chthonic' },
                summary: { pt: 'Resistência: Necrótico • Toque Arrepiante • Vitalidade Falsa (Nv. 3) • Raio do Enfraquecimento (Nv. 5)', en: 'Resistance: Necrotic • Chill Touch • False Life (Lvl 3) • Ray of Enfeeblement (Lvl 5)' },
                desc: {
                    pt: 'Ligado a Carceri, Gehenna ou Hades: você recebe Resistência a dano Necrótico e conhece o truque Toque Arrepiante. No 3º nível aprende Vitalidade Falsa; no 5º nível aprende Raio do Enfraquecimento.',
                    en: 'Tied to Carceri, Gehenna, or Hades: you have Resistance to Necrotic damage and know the Chill Touch cantrip. At 3rd level you gain False Life, and at 5th level Ray of Enfeeblement.'
                }
            },
            {
                name: { pt: 'Infernal (Infernal)', en: 'Infernal' },
                summary: { pt: 'Resistência: Fogo • Raio de Fogo • Repreensão Infernal (Nv. 3) • Escuridão (Nv. 5)', en: 'Resistance: Fire • Fire Bolt • Hellish Rebuke (Lvl 3) • Darkness (Lvl 5)' },
                desc: {
                    pt: 'Ligado aos Nove Infernos: você recebe Resistência a dano de Fogo e conhece o truque Raio de Fogo. No 3º nível aprende Repreensão Infernal; no 5º nível aprende Escuridão.',
                    en: 'Tied to the Nine Hells: you have Resistance to Fire damage and know the Fire Bolt cantrip. At 3rd level you gain Hellish Rebuke, and at 5th level Darkness.'
                }
            }
        ]
    }
];
