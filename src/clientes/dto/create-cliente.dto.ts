import { IsNotEmpty, IsString, Matches } from "class-validator";

export class CreateClienteDto {
    // Mhell: informa em português quando o nome do cliente é inválido.
    @IsString({ message: 'O nome deve ser um texto' })
    @IsNotEmpty({ message: 'O nome do cliente é obrigatório' })
    nome: string;

    @Matches(/^\d{10,11}$/, {
        message: 'Telefone deve ter DDD + Número, só dígitos (10 ou 11)'
    })
    telefone: string;
}
