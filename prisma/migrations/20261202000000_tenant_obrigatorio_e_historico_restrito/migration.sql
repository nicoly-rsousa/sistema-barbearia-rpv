-- Esta migration exige que os registros existentes já tenham empresa,
-- cliente e profissional associados. Ela não inventa associações para dados
-- antigos sem vínculo, pois isso poderia atribuí-los à barbearia errada.

ALTER TABLE `clientes`
    DROP FOREIGN KEY `clientes_empresaId_fkey`;
ALTER TABLE `clientes` MODIFY `empresaId` INTEGER NOT NULL;
ALTER TABLE `clientes`
    ADD CONSTRAINT `clientes_empresaId_fkey`
    FOREIGN KEY (`empresaId`) REFERENCES `empresas`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `profissionais`
    DROP FOREIGN KEY `profissionais_empresaId_fkey`;
ALTER TABLE `profissionais` MODIFY `empresaId` INTEGER NOT NULL;
ALTER TABLE `profissionais`
    ADD CONSTRAINT `profissionais_empresaId_fkey`
    FOREIGN KEY (`empresaId`) REFERENCES `empresas`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `servicos`
    DROP FOREIGN KEY `servicos_empresaId_fkey`;
ALTER TABLE `servicos` MODIFY `empresaId` INTEGER NOT NULL;
ALTER TABLE `servicos`
    ADD CONSTRAINT `servicos_empresaId_fkey`
    FOREIGN KEY (`empresaId`) REFERENCES `empresas`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `agendamentos`
    DROP FOREIGN KEY `agendamentos_empresaId_fkey`,
    DROP FOREIGN KEY `agendamentos_clienteId_fkey`,
    DROP FOREIGN KEY `agendamentos_profissionalId_fkey`;
ALTER TABLE `agendamentos`
    MODIFY `empresaId` INTEGER NOT NULL,
    MODIFY `clienteId` INTEGER NOT NULL,
    MODIFY `profissionalId` INTEGER NOT NULL;
ALTER TABLE `agendamentos`
    ADD CONSTRAINT `agendamentos_empresaId_fkey`
        FOREIGN KEY (`empresaId`) REFERENCES `empresas`(`id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT `agendamentos_clienteId_fkey`
        FOREIGN KEY (`clienteId`) REFERENCES `clientes`(`id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT `agendamentos_profissionalId_fkey`
        FOREIGN KEY (`profissionalId`) REFERENCES `profissionais`(`id`)
        ON DELETE RESTRICT ON UPDATE CASCADE;
