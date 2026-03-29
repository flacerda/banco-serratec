-- Script de Limpeza e Criação do Banco de Dados para as Aulas
-- Foco Exclusivo: Domínio da Universidade
-- Execute este script para resetar seu banco para o estado original e funcional!

-- =======================================================
-- 1. Remoção de tabelas antigas (CASCADE apaga as dependências)
-- =======================================================
DROP TABLE IF EXISTS matricula CASCADE;
DROP TABLE IF EXISTS disciplina CASCADE;
DROP TABLE IF EXISTS aluno CASCADE;
DROP TABLE IF EXISTS curso CASCADE;
DROP TABLE IF EXISTS docente CASCADE;

-- =======================================================
-- 2. Criação das Tabelas
-- =======================================================
CREATE TABLE docente (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    titulacao VARCHAR(50) NOT NULL
);

CREATE TABLE curso (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    carga_horaria INT NOT NULL,
    docente_id INT REFERENCES docente(id) ON DELETE SET NULL
);

CREATE TABLE aluno (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    curso_id INT REFERENCES curso(id) ON DELETE SET NULL
);

CREATE TABLE disciplina (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    creditos INT NOT NULL
);

CREATE TABLE matricula (
    aluno_id INT REFERENCES aluno(id) ON DELETE CASCADE,
    disciplina_id INT REFERENCES disciplina(id) ON DELETE CASCADE,
    data_matricula DATE DEFAULT CURRENT_DATE,
    PRIMARY KEY (aluno_id, disciplina_id)
);

-- =======================================================
-- 3. Inserção de Dados (População)
-- =======================================================

-- Docentes
INSERT INTO docente (nome, titulacao) VALUES
('Ana Souza', 'Doutora'),
('Carlos Lima', 'Mestre'),
('Roberto Almeida', 'Especialista'),
('Patricia Fontes', 'Mestra');

-- Cursos
INSERT INTO curso (nome, carga_horaria, docente_id) VALUES
('Engenharia de Software', 3200, 1),
('Ciência de Dados', 2800, 2),
('Análise de Sistemas', 2400, 3),
('Segurança da Informação', 2600, 2);

-- Alunos
INSERT INTO aluno (nome, curso_id) VALUES
('João Silva', 1),
('Maria Santos', 2),
('Pedro Rocha', 1),
('Lucas Fantasma', 3),
('Ana Oliveira', 2),
('Marcos Silva', 1),
('Alice Wonderland', 4),
('Usuario Sem Curso', NULL); -- Aluno para exemplificar IS NULL de FK

-- Disciplinas
INSERT INTO disciplina (nome, creditos) VALUES
('Algoritmos', 4),
('Banco de Dados I', 4),
('Estrutura de Dados', 4),
('Inteligência Artificial', 2),
('Redes de Computadores', 4);

-- Matrículas (Exemplo de relação N:M)
INSERT INTO matricula (aluno_id, disciplina_id, data_matricula) VALUES
(1, 1, '2023-08-01'),
(1, 2, '2023-08-01'),
(2, 2, '2023-08-02'),
(2, 4, '2023-08-05'),
(3, 1, '2023-08-10'),
(4, 5, '2023-08-12'),
(5, 3, '2023-08-15');

-- Script Concluído com Sucesso!
