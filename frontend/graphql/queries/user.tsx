import { gql } from "@apollo/client";

export const GET_USER_BY_USERNAME = gql`
    query GetUserByUsername($name: String!) {
        getUserByUsername(name: $name) {
            userId
            name
        }
    }
`;
