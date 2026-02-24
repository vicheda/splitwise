import { gql } from "@apollo/client";

export const CREATE_USER = gql`
    mutation CreateUser($name: String!, $username: String!) {
        createUser(name: $name, username: $username) {
            userId
            username
        }
    }
`;