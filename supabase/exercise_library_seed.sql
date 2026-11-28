-- FitLevup/Strivon — seed idempotente da biblioteca de exercícios com GIFs
-- Fonte dos GIFs: yuhonas/free-exercise-db (The Unlicense / Public Domain).
-- Gerado a partir de js/exerciseLibrary.js. Não usa service_role no frontend.

insert into public.exercise_library (
  exercise_key, exercise_name, muscle_group, equipment, gif_url, gif_status,
  gif_license, gif_source_url, gif_author, gif_requires_attribution,
  instructions, common_mistakes, difficulty
) values
  ('supino-reto', 'Supino reto', 'Peito', 'Barra', 'assets/exercises/gifs/peito/supino-reto.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deite no banco com os pés firmes no chão.
Pegada um pouco mais aberta que os ombros.
Desça a barra até próximo ao peito com controle.
Empurre para cima sem tirar os ombros do banco.', 'Quicar a barra no peito.
Levantar os quadris do banco.
Cotovelos abrindo demais (90°).', 'intermediario'),
  ('supino-inclinado', 'Supino inclinado', 'Peito', 'Halteres', 'assets/exercises/gifs/peito/supino-inclinado.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ajuste o banco a 30-45°.
Segure os halteres na linha do peito alto.
Empurre para cima até quase estender.
Desça controlando a fase negativa.', 'Inclinação alta demais vira ombro.
Descer rápido sem controle.', 'intermediario'),
  ('supino-declinado', 'Supino declinado', 'Peito', 'Barra', 'assets/exercises/gifs/peito/supino-declinado.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Banco declinado, pés presos.
Desça a barra até a base do peito.
Empurre de volta com controle.', 'Amplitude muito curta.
Travar respiração por muito tempo.', 'intermediario'),
  ('crucifixo', 'Crucifixo', 'Peito', 'Halteres', 'assets/exercises/gifs/peito/crucifixo.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deite com halteres acima do peito.
Abra os braços em arco com leve flexão de cotovelo.
Sinta o alongamento e volte juntando.', 'Flexionar muito o cotovelo (vira supino).
Usar carga alta demais.', 'iniciante'),
  ('crucifixo-maquina', 'Crucifixo máquina (voador)', 'Peito', 'Máquina', 'assets/exercises/gifs/peito/crucifixo-maquina.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ajuste o assento na altura do peito.
Junte os braços à frente contraindo o peito.
Volte controlando.', 'Soltar a carga de volta.
Encolher os ombros.', 'iniciante'),
  ('crossover', 'Crossover na polia', 'Peito', 'Polia', 'assets/exercises/gifs/peito/crossover.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Polias altas, um pé à frente.
Puxe os cabos cruzando à frente do corpo.
Contraia e retorne devagar.', 'Usar impulso do tronco.
Amplitude curta.', 'intermediario'),
  ('flexao', 'Flexão de braço', 'Peito', 'Peso corporal', 'assets/exercises/gifs/peito/flexao.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Mãos na largura dos ombros.
Corpo reto, desça até o peito quase tocar o chão.
Empurre de volta.', 'Quadril caindo ou subindo.
Amplitude parcial.', 'iniciante'),
  ('puxada-alta', 'Puxada alta (pulldown)', 'Costas', 'Polia', 'assets/exercises/gifs/costas/puxada-alta.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pegada aberta na barra.
Puxe até a parte alta do peito.
Aperte as escápulas e volte controlando.', 'Puxar atrás da nuca.
Balançar o tronco.', 'iniciante'),
  ('remada-baixa', 'Remada baixa', 'Costas', 'Polia', 'assets/exercises/gifs/costas/remada-baixa.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado, costas retas.
Puxe o cabo até o abdômen.
Aperte as costas e volte.', 'Curvar a lombar.
Usar só os braços.', 'iniciante'),
  ('remada-curvada', 'Remada curvada', 'Costas', 'Barra', 'assets/exercises/gifs/costas/remada-curvada.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Tronco inclinado ~45°, lombar neutra.
Puxe a barra até o abdômen.
Desça controlando.', 'Arredondar a lombar.
Levantar o tronco no movimento.', 'intermediario'),
  ('remada-serrote', 'Remada serrote (unilateral)', 'Costas', 'Halter', 'assets/exercises/gifs/costas/remada-serrote.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Apoie joelho e mão no banco.
Puxe o halter até a cintura.
Desça alongando.', 'Girar o tronco.
Puxar com o bíceps só.', 'iniciante'),
  ('barra-fixa', 'Barra fixa', 'Costas', 'Peso corporal', 'assets/exercises/gifs/costas/barra-fixa.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pegada pronada aberta.
Puxe até o queixo passar a barra.
Desça controlando até estender.', 'Balançar (kipping) sem querer.
Amplitude parcial.', 'avancado'),
  ('levantamento-terra', 'Levantamento terra', 'Costas', 'Barra', 'assets/exercises/gifs/costas/levantamento-terra.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pés na largura do quadril, barra junto à canela.
Lombar neutra, peito aberto.
Suba empurrando o chão e estendendo quadril.
Desça controlando.', 'Arredondar a lombar.
Barra longe do corpo.', 'avancado'),
  ('agachamento-livre', 'Agachamento livre', 'Pernas', 'Barra', 'assets/exercises/gifs/pernas/agachamento-livre.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Barra no trapézio, pés na largura dos ombros.
Desça empurrando o quadril para trás.
Desça até coxas paralelas.
Suba empurrando o chão.', 'Joelhos colapsando para dentro.
Calcanhar saindo do chão.
Lombar arredondando.', 'intermediario'),
  ('leg-press', 'Leg press 45°', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/leg-press.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pés na plataforma na largura dos ombros.
Desça flexionando até ~90°.
Empurre sem travar os joelhos.', 'Tirar o quadril do apoio.
Travar os joelhos no topo.', 'iniciante'),
  ('hack-squat', 'Hack squat', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/hack-squat.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Costas apoiadas no encosto.
Desça controlando até ~90°.
Suba empurrando os calcanhares.', 'Descer pouco.
Joelho para dentro.', 'intermediario'),
  ('cadeira-extensora', 'Cadeira extensora', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/cadeira-extensora.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ajuste o apoio acima do tornozelo.
Estenda as pernas contraindo o quadríceps.
Volte controlando.', 'Usar impulso.
Soltar a carga na volta.', 'iniciante'),
  ('mesa-flexora', 'Mesa flexora', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/mesa-flexora.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deitado, apoio nos tornozelos.
Flexione os joelhos puxando os calcanhares.
Volte controlando.', 'Levantar o quadril.
Amplitude curta.', 'iniciante'),
  ('cadeira-flexora', 'Cadeira flexora', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/cadeira-flexora.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado, apoio atrás dos tornozelos.
Flexione os joelhos.
Volte controlando.', 'Usar impulso.
Descolar as costas.', 'iniciante'),
  ('stiff', 'Stiff', 'Pernas', 'Barra', 'assets/exercises/gifs/pernas/stiff.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pernas semi-estendidas.
Desça a barra rente às pernas empurrando o quadril.
Suba contraindo o posterior.', 'Arredondar a lombar.
Flexionar muito os joelhos.', 'intermediario'),
  ('avanco', 'Avanço (afundo)', 'Pernas', 'Halteres', 'assets/exercises/gifs/pernas/avanco.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Passo à frente, tronco ereto.
Desça até o joelho de trás quase tocar.
Volte empurrando o calcanhar da frente.', 'Joelho passando muito da ponta do pé.
Tronco inclinado.', 'intermediario'),
  ('bulgaro', 'Agachamento búlgaro', 'Pernas', 'Halteres', 'assets/exercises/gifs/pernas/bulgaro.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pé de trás apoiado no banco.
Desça flexionando a perna da frente.
Suba empurrando o calcanhar.', 'Inclinar demais o tronco.
Base muito curta.', 'avancado'),
  ('panturrilha-pe', 'Panturrilha em pé', 'Panturrilha', 'Máquina', 'assets/exercises/gifs/panturrilha/panturrilha-pe.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ponta dos pés no apoio.
Suba na ponta dos pés ao máximo.
Desça alongando.', 'Amplitude curta.
Movimento rápido sem contração.', 'iniciante'),
  ('panturrilha-sentado', 'Panturrilha sentado', 'Panturrilha', 'Máquina', 'assets/exercises/gifs/panturrilha/panturrilha-sentado.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Joelhos sob o apoio.
Eleve os calcanhares contraindo.
Desça alongando.', 'Pouca amplitude.
Apoio mal posicionado.', 'iniciante'),
  ('elevacao-pelvica', 'Elevação pélvica (hip thrust)', 'Glúteos', 'Barra', 'assets/exercises/gifs/gluteos/elevacao-pelvica.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Costas apoiadas no banco, barra no quadril.
Eleve o quadril contraindo os glúteos.
Desça controlando.', 'Hiperextender a lombar.
Amplitude curta.', 'intermediario'),
  ('gluteo-polia', 'Glúteo na polia (coice)', 'Glúteos', 'Polia', 'assets/exercises/gifs/gluteos/gluteo-polia.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Tornozeleira na polia baixa.
Estenda a perna para trás contraindo o glúteo.
Volte controlando.', 'Arquear a lombar.
Usar impulso.', 'iniciante'),
  ('abdutora', 'Cadeira abdutora', 'Glúteos', 'Máquina', 'assets/exercises/gifs/gluteos/abdutora.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado, joelhos nos apoios.
Abra as pernas contra a resistência.
Volte controlando.', 'Inclinar o tronco para forçar.
Movimento muito rápido.', 'iniciante'),
  ('adutora', 'Cadeira adutora', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/adutora.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado, joelhos abertos nos apoios.
Feche as pernas contra a resistência.
Volte controlando.', 'Amplitude exagerada.
Soltar a carga.', 'iniciante'),
  ('desenvolvimento', 'Desenvolvimento', 'Ombro', 'Halteres', 'assets/exercises/gifs/ombros/desenvolvimento.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado, halteres na altura dos ombros.
Empurre para cima até quase estender.
Desça controlando.', 'Arquear a lombar.
Descer pouco.', 'intermediario'),
  ('elevacao-lateral', 'Elevação lateral', 'Ombro', 'Halteres', 'assets/exercises/gifs/ombros/elevacao-lateral.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Halteres ao lado do corpo.
Eleve até a linha dos ombros.
Desça controlando.', 'Usar impulso.
Subir acima dos ombros encolhendo o trapézio.', 'iniciante'),
  ('elevacao-frontal', 'Elevação frontal', 'Ombro', 'Halteres', 'assets/exercises/gifs/ombros/elevacao-frontal.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Halteres à frente das coxas.
Eleve à frente até a altura dos ombros.
Desça controlando.', 'Balançar o tronco.
Subir alto demais.', 'iniciante'),
  ('remada-alta', 'Remada alta', 'Ombro', 'Barra', 'assets/exercises/gifs/ombros/remada-alta.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pegada fechada na barra.
Puxe a barra até a altura do peito alto.
Desça controlando.', 'Subir os cotovelos muito acima dos ombros.
Usar impulso.', 'intermediario'),
  ('crucifixo-invertido', 'Crucifixo invertido', 'Ombro', 'Halteres', 'assets/exercises/gifs/ombros/crucifixo-invertido.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Tronco inclinado à frente.
Abra os braços para trás contraindo o posterior do ombro.
Volte controlando.', 'Usar trapézio.
Carga alta demais.', 'iniciante'),
  ('face-pull', 'Face pull', 'Ombro', 'Polia', 'assets/exercises/gifs/ombros/face-pull.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Polia na altura do rosto, corda.
Puxe a corda em direção ao rosto abrindo os cotovelos.
Volte controlando.', 'Puxar muito baixo.
Usar carga excessiva.', 'iniciante'),
  ('rosca-direta', 'Rosca direta', 'Bíceps', 'Barra', 'assets/exercises/gifs/biceps/rosca-direta.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Cotovelos junto ao corpo.
Flexione a barra até a contração máxima.
Desça controlando.', 'Balançar o tronco.
Mover os cotovelos para frente.', 'iniciante'),
  ('rosca-alternada', 'Rosca alternada', 'Bíceps', 'Halteres', 'assets/exercises/gifs/biceps/rosca-alternada.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Halteres ao lado do corpo.
Flexione um braço por vez.
Desça controlando.', 'Impulso de ombro.
Soltar na volta.', 'iniciante'),
  ('rosca-martelo', 'Rosca martelo', 'Bíceps', 'Halteres', 'assets/exercises/gifs/biceps/rosca-martelo.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pegada neutra (polegar para cima).
Flexione mantendo a pegada neutra.
Desça controlando.', 'Girar o punho.
Usar impulso.', 'iniciante'),
  ('rosca-scott', 'Rosca scott', 'Bíceps', 'Máquina', 'assets/exercises/gifs/biceps/rosca-scott.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Braços apoiados no banco scott.
Flexione até a contração.
Desça sem estender totalmente de forma brusca.', 'Estender com solavanco.
Tirar os braços do apoio.', 'iniciante'),
  ('rosca-concentrada', 'Rosca concentrada', 'Bíceps', 'Halter', 'assets/exercises/gifs/biceps/rosca-concentrada.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Cotovelo apoiado na coxa.
Flexione concentrando no bíceps.
Desça controlando.', 'Usar o ombro.
Movimento rápido.', 'iniciante'),
  ('triceps-pulley', 'Tríceps pulley', 'Tríceps', 'Polia', 'assets/exercises/gifs/triceps/triceps-pulley.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Cotovelos junto ao corpo.
Estenda os braços para baixo.
Volte controlando até 90°.', 'Abrir os cotovelos.
Inclinar o tronco para forçar.', 'iniciante'),
  ('triceps-testa', 'Tríceps testa', 'Tríceps', 'Barra', 'assets/exercises/gifs/triceps/triceps-testa.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deitado, barra acima da testa.
Flexione os cotovelos descendo a barra.
Estenda de volta.', 'Mover os cotovelos.
Descer rápido demais.', 'intermediario'),
  ('triceps-frances', 'Tríceps francês', 'Tríceps', 'Halter', 'assets/exercises/gifs/triceps/triceps-frances.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Halter acima da cabeça.
Desça atrás da nuca flexionando os cotovelos.
Estenda de volta.', 'Abrir os cotovelos.
Arquear a lombar.', 'intermediario'),
  ('mergulho', 'Mergulho (paralelas)', 'Tríceps', 'Peso corporal', 'assets/exercises/gifs/triceps/mergulho.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Apoie nas paralelas, corpo ereto.
Desça flexionando os cotovelos.
Empurre de volta.', 'Descer demais (estresse no ombro).
Balançar o corpo.', 'avancado'),
  ('prancha', 'Prancha', 'Abdômen', 'Peso corporal', 'assets/exercises/gifs/abdomen/prancha.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Apoie antebraços e pontas dos pés.
Mantenha o corpo reto e o abdômen contraído.
Segure o tempo alvo.', 'Quadril caindo.
Elevar demais o quadril.', 'iniciante'),
  ('abdominal-crunch', 'Abdominal crunch', 'Abdômen', 'Peso corporal', 'assets/exercises/gifs/abdomen/abdominal-crunch.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deitado, joelhos flexionados.
Eleve o tronco contraindo o abdômen.
Desça controlando.', 'Puxar o pescoço.
Usar impulso.', 'iniciante'),
  ('abdominal-infra', 'Abdominal infra (elevação de pernas)', 'Abdômen', 'Peso corporal', 'assets/exercises/gifs/abdomen/abdominal-infra.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deitado, pernas estendidas.
Eleve as pernas contraindo o baixo abdômen.
Desça sem tocar o chão.', 'Arquear a lombar.
Usar impulso.', 'iniciante'),
  ('obliquo', 'Abdominal oblíquo', 'Abdômen', 'Peso corporal', 'assets/exercises/gifs/abdomen/obliquo.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado ou deitado, gire o tronco.
Toque alternando os lados.
Controle o movimento.', 'Girar só os braços.
Velocidade sem controle.', 'iniciante'),
  ('esteira', 'Esteira', 'Cardio', 'Esteira', 'assets/exercises/gifs/cardio/esteira.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ajuste velocidade e inclinação.
Mantenha postura ereta.
Controle a respiração.', 'Segurar a barra o tempo todo.
Passada exagerada.', 'iniciante'),
  ('bike', 'Bike ergométrica', 'Cardio', 'Bicicleta', 'assets/exercises/gifs/cardio/bike.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ajuste o banco na altura do quadril.
Pedale em ritmo constante.
Mantenha o tronco estável.', 'Banco baixo demais.
Pedalar só com a ponta do pé.', 'iniciante'),
  ('eliptico', 'Elíptico', 'Cardio', 'Elíptico', 'assets/exercises/gifs/cardio/eliptico.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pés nas plataformas, mãos nas alças.
Mova braços e pernas em ritmo.
Mantenha postura ereta.', 'Apoiar todo o peso nas mãos.
Cadência irregular.', 'iniciante'),
  ('corda', 'Pular corda', 'Cardio', 'Corda', 'assets/exercises/gifs/cardio/corda.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Saltos baixos na ponta dos pés.
Gire a corda com os punhos.
Mantenha ritmo constante.', 'Saltos muito altos.
Braços abertos demais.', 'intermediario')
on conflict (exercise_key) do update set
  exercise_name = excluded.exercise_name,
  muscle_group = excluded.muscle_group,
  equipment = excluded.equipment,
  gif_url = excluded.gif_url,
  gif_status = excluded.gif_status,
  gif_license = excluded.gif_license,
  gif_source_url = excluded.gif_source_url,
  gif_author = excluded.gif_author,
  gif_requires_attribution = excluded.gif_requires_attribution,
  instructions = excluded.instructions,
  common_mistakes = excluded.common_mistakes,
  difficulty = excluded.difficulty;
