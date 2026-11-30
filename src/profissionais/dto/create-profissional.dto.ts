import { IsNotEmpty, IsString } from "class-validator";

export class CreateProfissionaisDto {
    // Mhell: valida o nome do profissional com mensagens claras para a recepção.
    @IsString({ message: 'O nome deve ser um texto' })
    @IsNotEmpty({ message: 'O nome do profissional é obrigatório' })
    nome: string
}
