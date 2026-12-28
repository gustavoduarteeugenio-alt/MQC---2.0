-- Revisão: o aluno pode refazer, de propósito, questões que já respondeu.
--
-- O ranking geral soma uma linha por acerto (get_training_ranking). Sem
-- distinguir a revisão, bastaria refazer as mesmas dez questões em laço para
-- subir na tabela, e o botão novo viraria um atalho.
--
-- A marca existe para isso, e só para isso. A estatística por matéria continua
-- contando a tentativa mais recente de cada questão (ver fetchExamAttempts em
-- src/lib/stats.ts, que deduplica por question_id mantendo a mais nova), e é
-- justamente isso que faz a revisão valer a pena: quem errou e depois acertou
-- vê o percentual subir. Ali repetir não infla nada, porque cada questão
-- continua valendo uma.

ALTER TABLE public.attempts
  ADD COLUMN IF NOT EXISTS revisao boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.attempts.revisao IS
  'Tentativa feita no modo revisão: conta na estatística do aluno, não no ranking.';

-- Índice para a varredura do ranking, que agora filtra por esta coluna.
CREATE INDEX IF NOT EXISTS idx_attempts_ranking
  ON public.attempts (user_id)
  WHERE is_correct AND NOT revisao;

CREATE OR REPLACE FUNCTION public.get_training_ranking(_limit integer DEFAULT 20)
RETURNS TABLE(rank_position bigint, user_id uuid, display_name text, correct_count bigint, is_anonymous boolean)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  WITH agg AS (
    SELECT a.user_id, COUNT(*) FILTER (WHERE a.is_correct AND NOT a.revisao) AS correct_count
    FROM public.attempts a
    GROUP BY a.user_id
    HAVING COUNT(*) FILTER (WHERE a.is_correct AND NOT a.revisao) > 0
  ),
  ranked AS (
    SELECT
      ROW_NUMBER() OVER (ORDER BY agg.correct_count DESC, agg.user_id) AS rank_position,
      agg.user_id,
      COALESCE(p.show_in_ranking, true) AS show_name,
      COALESCE(NULLIF(p.full_name, ''), split_part(p.email, '@', 1), 'Recruta') AS full_name,
      agg.correct_count
    FROM agg
    LEFT JOIN public.profiles p ON p.user_id = agg.user_id
  )
  SELECT
    rank_position,
    user_id,
    CASE WHEN show_name THEN full_name ELSE 'Anônimo' END AS display_name,
    correct_count,
    NOT show_name AS is_anonymous
  FROM ranked
  ORDER BY rank_position
  LIMIT GREATEST(_limit, 1);
$$;

CREATE OR REPLACE FUNCTION public.get_my_training_rank()
RETURNS TABLE(rank_position bigint, correct_count bigint, total_users bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  WITH agg AS (
    SELECT a.user_id, COUNT(*) FILTER (WHERE a.is_correct AND NOT a.revisao) AS correct_count
    FROM public.attempts a
    GROUP BY a.user_id
    HAVING COUNT(*) FILTER (WHERE a.is_correct AND NOT a.revisao) > 0
  ),
  ranked AS (
    SELECT
      ROW_NUMBER() OVER (ORDER BY correct_count DESC, user_id) AS rank_position,
      user_id,
      correct_count
    FROM agg
  )
  SELECT r.rank_position, r.correct_count, (SELECT COUNT(*) FROM ranked)::bigint AS total_users
  FROM ranked r
  WHERE r.user_id = auth.uid();
$$;

GRANT EXECUTE ON FUNCTION public.get_training_ranking(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_training_rank() TO authenticated;
