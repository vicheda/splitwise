import { gql } from "@apollo/client";

export const CREATE_USER = gql`
    mutation CreateUser($name: String!) {
        createUser(name: $name) {
            userId
            name
        }
    }
`;